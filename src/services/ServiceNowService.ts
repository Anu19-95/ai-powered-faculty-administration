/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios, { AxiosInstance } from "axios";
import { ServiceNowTicket, ServiceNowPriority, ServiceNowStatus, UserRole, LeaveStatus } from "../types/schema";
import { db } from "./db";

export interface CreateTicketParams {
  submitterUserId: string;
  submitterName: string;
  title: string;
  description: string;
  priority: ServiceNowPriority;
  category?: string;
  subcategory?: string;
  caller?: string;
  assignedGroup?: string;
  assignedTo?: string;
}

export interface ServiceNowConfigStatus {
  instanceUrl: string;
  connectionStatus: "CONNECTED" | "UNCONFIGURED" | "ERROR";
  authenticationStatus: "AUTHENTICATED" | "UNAUTHORIZED" | "PENDING";
  lastSyncTime: string;
  healthStatus: "HEALTHY" | "DEGRADED" | "DOWN";
  errorDetails?: string;
}

export class ServiceNowService {
  private axiosInstance: AxiosInstance | null = null;
  private lastSyncTime: string = "Never";
  private healthStatus: "HEALTHY" | "DEGRADED" | "DOWN" = "HEALTHY";
  private connectionStatus: "CONNECTED" | "UNCONFIGURED" | "ERROR" = "UNCONFIGURED";
  private authenticationStatus: "AUTHENTICATED" | "UNAUTHORIZED" | "PENDING" = "PENDING";

  constructor() {
    this.initializeClient();
  }

  /**
   * Initializes the Axios client using environment variables
   */
  public initializeClient(): void {
    const instance = process.env.SERVICENOW_INSTANCE || "";
    const username = process.env.SERVICENOW_USERNAME || "";
    const password = process.env.SERVICENOW_PASSWORD || "";

    if (!instance || !username || !password || username === "admin" && !password) {
      this.axiosInstance = null;
      this.connectionStatus = "UNCONFIGURED";
      this.authenticationStatus = "PENDING";
      console.log("ServiceNow credentials not configured. Running in high-fidelity LOCAL DEMO fallback mode.");
      return;
    }

    // Clean URL
    let cleanUrl = instance.trim();
    if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) {
      cleanUrl = `https://${cleanUrl}`;
    }
    if (cleanUrl.endsWith("/")) {
      cleanUrl = cleanUrl.slice(0, -1);
    }

    this.axiosInstance = axios.create({
      baseURL: cleanUrl,
      timeout: 10000,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      auth: {
        username: username.trim(),
        password: password.trim(),
      },
    });

    this.connectionStatus = "CONNECTED";
    this.authenticationStatus = "AUTHENTICATED";
    this.healthStatus = "HEALTHY";
    console.log(`ServiceNow real REST client initialized for: ${cleanUrl}`);
  }

  /**
   * Check if ServiceNow connection is active
   */
  public isRealServiceNowActive(): boolean {
    return this.axiosInstance !== null && this.connectionStatus === "CONNECTED";
  }

  /**
   * Test the connection to the ServiceNow instance
   */
  public async testConnection(): Promise<{ success: boolean; message: string; error?: string }> {
    this.initializeClient();

    if (!this.axiosInstance) {
      return {
        success: false,
        message: "ServiceNow credentials are not configured in environment variables / AI Studio Secrets.",
        error: "Credentials missing",
      };
    }

    try {
      // Fetch a single incident as a health probe
      const response = await this.axiosInstance.get("/api/now/table/incident", {
        params: { sysparm_limit: 1 },
      });

      if (response.status === 200) {
        this.connectionStatus = "CONNECTED";
        this.authenticationStatus = "AUTHENTICATED";
        this.healthStatus = "HEALTHY";
        return {
          success: true,
          message: "Successfully connected to ServiceNow PDI Instance! Authentication is verified.",
        };
      } else {
        throw new Error(`Unexpected response code: ${response.status}`);
      }
    } catch (error: any) {
      console.error("ServiceNow connection test failed:", error.message || error);
      this.connectionStatus = "ERROR";
      this.healthStatus = "DOWN";

      if (error.response) {
        if (error.response.status === 401) {
          this.authenticationStatus = "UNAUTHORIZED";
          return {
            success: false,
            message: "Authentication failed: Invalid credentials provided. Please check username and password.",
            error: "Unauthorized",
          };
        }
        return {
          success: false,
          message: `Connection failed with status code ${error.response.status} from ServiceNow.`,
          error: error.message,
        };
      }

      return {
        success: false,
        message: `Network failure connecting to ServiceNow instance: ${error.message || "Unknown error"}. Is the PDI asleep?`,
        error: error.message || "Network Error",
      };
    }
  }

  /**
   * Fetch all incidents from ServiceNow and write them to our local DB
   */
  public async syncWithServiceNow(): Promise<{ success: boolean; syncedCount: number; message: string }> {
    if (!this.isRealServiceNowActive()) {
      return {
        success: false,
        syncedCount: 0,
        message: "Cannot sync: ServiceNow client is not configured.",
      };
    }

    try {
      console.log("Syncing incidents from ServiceNow...");
      // Fetch latest incidents
      const response = await this.axiosInstance!.get("/api/now/table/incident", {
        params: {
          sysparm_query: "ORDERBYdesc_sys_created_on",
          sysparm_limit: 50,
        },
      });

      const snIncidents = response.data.result || [];
      let syncedCount = 0;

      for (const inc of snIncidents) {
        const sysId = inc.sys_id;
        const ticketNum = inc.number;
        const title = inc.short_description || "No Title";
        const desc = inc.description || "No Description";

        // Map priority
        let priority = ServiceNowPriority.MEDIUM;
        if (inc.priority === "1") priority = ServiceNowPriority.CRITICAL;
        else if (inc.priority === "2") priority = ServiceNowPriority.HIGH;
        else if (inc.priority === "3") priority = ServiceNowPriority.MEDIUM;
        else if (inc.priority === "4" || inc.priority === "5") priority = ServiceNowPriority.LOW;

        // Map status
        let status = ServiceNowStatus.NEW;
        if (inc.state === "1") status = ServiceNowStatus.NEW;
        else if (inc.state === "2" || inc.state === "3") status = ServiceNowStatus.IN_PROGRESS;
        else if (inc.state === "6") status = ServiceNowStatus.RESOLVED;
        else if (inc.state === "7" || inc.state === "5") status = ServiceNowStatus.CLOSED;

        // Fetch comments from Journal table for this incident
        let comments: string[] = [];
        try {
          const journalRes = await this.axiosInstance!.get("/api/now/table/sys_journal_field", {
            params: {
              sysparm_query: `element_id=${sysId}`,
              sysparm_limit: 20,
            },
          });
          const journalItems = journalRes.data.result || [];
          comments = journalItems
            .sort((a: any, b: any) => new Date(a.sys_created_on).getTime() - new Date(b.sys_created_on).getTime())
            .map((j: any) => `[${new Date(j.sys_created_on).toLocaleString()}] ${j.sys_created_by}: ${j.value}`);
        } catch (je) {
          console.log(`Failed to fetch journal comments for incident ${ticketNum}, falling back to default info`);
        }

        if (comments.length === 0) {
          comments = [
            `System notice: Incident imported from ServiceNow.`,
            `Caller: ${inc.caller_id?.display_value || "PDI Guest Caller"}`,
            `Category: ${inc.category || "General"} | Subcategory: ${inc.subcategory || "None"}`
          ];
        }

        // Upsert into our local JSON database cache
        const existingIdx = db.serviceNowTickets.findIndex(t => t.ticketNumber === ticketNum);
        const mappedTicket: ServiceNowTicket = {
          id: sysId, // Store ServiceNow sys_id as local ID
          ticketNumber: ticketNum,
          submitterUserId: "user-admin", // System assigned (NECN Admin)
          submitterName: inc.caller_id?.display_value || "ServiceNow Caller",
          title,
          description: `${desc}\n\n[ServiceNow Metadata]\nCategory: ${inc.category || "N/A"}\nSubcategory: ${inc.subcategory || "N/A"}\nAssigned Group: ${inc.assignment_group?.display_value || "N/A"}\nAssigned To: ${inc.assigned_to?.display_value || "N/A"}`,
          priority,
          status,
          comments,
          createdAt: inc.sys_created_on ? new Date(inc.sys_created_on).toISOString() : new Date().toISOString(),
          updatedAt: inc.sys_updated_on ? new Date(inc.sys_updated_on).toISOString() : new Date().toISOString(),
        };

        if (existingIdx !== -1) {
          db.serviceNowTickets[existingIdx] = mappedTicket;
        } else {
          db.serviceNowTickets.push(mappedTicket);
        }
        syncedCount++;
      }

      this.lastSyncTime = new Date().toLocaleString();
      this.healthStatus = "HEALTHY";
      db.save();

      return {
        success: true,
        syncedCount,
        message: `Successfully synchronized ${syncedCount} incidents from ServiceNow!`,
      };
    } catch (error: any) {
      console.error("ServiceNow Synchronization failed:", error.message || error);
      this.healthStatus = "DEGRADED";
      return {
        success: false,
        syncedCount: 0,
        message: `Failed to synchronize: ${error.message || "Unknown communication error"}`,
      };
    }
  }

  /**
   * Retrieves all tickets (real ServiceNow or mock fallback)
   */
  public async getTickets(): Promise<ServiceNowTicket[]> {
    if (this.isRealServiceNowActive()) {
      // Auto-sync in background to make sure we have latest
      this.syncWithServiceNow().catch(e => console.error("Background sync failed:", e));
    }
    return db.serviceNowTickets;
  }

  /**
   * Retrieves tickets filtered by submitter
   */
  public async getTicketsByUserId(userId: string): Promise<ServiceNowTicket[]> {
    const user = db.users.find(u => u.id === userId);
    if (!user) return [];

    const allTickets = await this.getTickets();
    if (user.role === UserRole.FACULTY) {
      // Faculty can see only their submitted tickets
      return allTickets.filter(
        t => t.submitterUserId === userId || t.submitterName.toLowerCase().includes(user.name.toLowerCase())
      );
    }
    return allTickets;
  }

  /**
   * Gets a specific ticket details
   */
  public async getTicketById(ticketId: string): Promise<ServiceNowTicket | undefined> {
    return db.serviceNowTickets.find(t => t.id === ticketId || t.ticketNumber === ticketId);
  }

  /**
   * Create an Incident in ServiceNow (and mirror to local DB)
   */
  public async createTicket(params: CreateTicketParams): Promise<ServiceNowTicket> {
    const isInc = params.title.toLowerCase().includes("issue") || params.title.toLowerCase().includes("not working") || params.title.toLowerCase().includes("broken");
    const prefix = isInc ? "INC" : "REQ";

    let sysId = `sn-ticket-${Date.now()}`;
    let ticketNumber = `${prefix}${Math.floor(100000 + Math.random() * 900000)}`;
    let comments = [
      `System auto-routed: Queue-Education-IT Support`,
      `Ticket registered successfully inside portal database.`
    ];

    if (this.isRealServiceNowActive()) {
      try {
        // Map priority to ServiceNow numbers
        let snPriority = "3"; // Medium
        if (params.priority === ServiceNowPriority.CRITICAL) snPriority = "1";
        else if (params.priority === ServiceNowPriority.HIGH) snPriority = "2";
        else if (params.priority === ServiceNowPriority.LOW) snPriority = "4";

        const payload = {
          short_description: params.title,
          description: params.description,
          priority: snPriority,
          urgency: snPriority === "1" ? "1" : (snPriority === "2" ? "2" : "3"),
          impact: snPriority === "1" ? "1" : (snPriority === "2" ? "2" : "3"),
          category: params.category || "Education",
          subcategory: params.subcategory || "Faculty Support",
          comments: `Filed via AI-Powered Faculty Admin Portal. Submitter: ${params.submitterName}. ID: ${params.submitterUserId}`,
        };

        const res = await this.axiosInstance!.post("/api/now/table/incident", payload);
        if (res.status === 201 || res.status === 200) {
          const createdInc = res.data.result;
          sysId = createdInc.sys_id;
          ticketNumber = createdInc.number;
          comments = [
            `ServiceNow Real-Time Sync Active.`,
            `Incident successfully opened in PDI Instance: ${ticketNumber}`,
            `Caller: ${params.submitterName}`,
            `Category: ${payload.category} | Subcategory: ${payload.subcategory}`
          ];
          console.log(`Real ServiceNow incident created: ${ticketNumber}`);
        }
      } catch (error: any) {
        console.error("Failed to create ServiceNow incident in PDI. Creating in Local Cache mode instead.", error.message);
        comments.push(`[SYSTEM WARN] PDI creation failed: ${error.message}. Local mirroring enabled.`);
      }
    }

    const newTicket: ServiceNowTicket = {
      id: sysId,
      ticketNumber,
      submitterUserId: params.submitterUserId,
      submitterName: params.submitterName,
      title: params.title,
      description: params.description,
      priority: params.priority,
      status: ServiceNowStatus.NEW,
      comments,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.serviceNowTickets.push(newTicket);

    // Audit log
    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      userId: params.submitterUserId,
      userName: params.submitterName,
      userRole: UserRole.FACULTY,
      action: "SERVICENOW_TICKET_CREATE",
      description: `Opened ServiceNow ${prefix} Incident ${ticketNumber}: ${params.title}`,
      ipAddress: "127.0.0.1",
      createdAt: new Date().toISOString()
    });

    db.save();
    return newTicket;
  }

  /**
   * Add Comment / Log to incident
   */
  public async addComment(ticketId: string, commenterName: string, comment: string): Promise<ServiceNowTicket | undefined> {
    const ticketIndex = db.serviceNowTickets.findIndex(t => t.id === ticketId || t.ticketNumber === ticketId);
    if (ticketIndex === -1) return undefined;

    const ticket = db.serviceNowTickets[ticketIndex];
    const timestamp = new Date().toLocaleString();
    const commentLine = `[${timestamp}] ${commenterName}: ${comment}`;
    
    ticket.comments.push(commentLine);
    ticket.updatedAt = new Date().toISOString();

    if (this.isRealServiceNowActive() && !ticketId.startsWith("sn-ticket-")) {
      try {
        // Post comment to actual incident in ServiceNow
        await this.axiosInstance!.put(`/api/now/table/incident/${ticket.id}`, {
          comments: comment,
        });
        console.log(`Successfully synced comment to ServiceNow incident: ${ticket.ticketNumber}`);
      } catch (error: any) {
        console.error(`Failed to push comment to ServiceNow: ${error.message}`);
        ticket.comments.push(`[SYSTEM NOTICE] Comment sync to ServiceNow PDI deferred: ${error.message}`);
      }
    }

    db.save();
    return ticket;
  }

  /**
   * Update Incident Status
   */
  public async updateTicketStatus(
    ticketId: string,
    status: ServiceNowStatus,
    updatedByUserId: string,
    updatedByUserName: string
  ): Promise<ServiceNowTicket | undefined> {
    const ticketIndex = db.serviceNowTickets.findIndex(t => t.id === ticketId || t.ticketNumber === ticketId);
    if (ticketIndex === -1) return undefined;

    const ticket = db.serviceNowTickets[ticketIndex];
    const oldStatus = ticket.status;
    ticket.status = status;
    ticket.updatedAt = new Date().toISOString();
    ticket.comments.push(`System notice: Status updated from ${oldStatus} to ${status} by ${updatedByUserName}`);

    if (this.isRealServiceNowActive() && !ticketId.startsWith("sn-ticket-")) {
      try {
        // Map ServiceNow State Code
        // New: "1", In Progress: "2", On Hold: "3", Resolved: "6", Closed: "7"
        let snState = "1";
        if (status === ServiceNowStatus.IN_PROGRESS) snState = "2";
        else if (status === ServiceNowStatus.RESOLVED) snState = "6";
        else if (status === ServiceNowStatus.CLOSED) snState = "7";

        await this.axiosInstance!.put(`/api/now/table/incident/${ticket.id}`, {
          state: snState,
          work_notes: `State transitioned to ${status} via College Admin Portal by ${updatedByUserName}.`,
        });
        console.log(`Successfully synced state transition to ServiceNow: ${ticket.ticketNumber}`);
      } catch (error: any) {
        console.error(`Failed to push status transition to ServiceNow: ${error.message}`);
        ticket.comments.push(`[SYSTEM NOTICE] Status sync to ServiceNow PDI deferred: ${error.message}`);
      }
    }

    // Log the status change to Institution Audits
    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      userId: updatedByUserId,
      userName: updatedByUserName,
      userRole: UserRole.STAFF,
      action: "SERVICENOW_TICKET_STATUS_UPDATE",
      description: `Updated ticket ${ticket.ticketNumber} status to ${status}`,
      ipAddress: "127.0.0.1",
      createdAt: new Date().toISOString()
    });

    db.save();
    return ticket;
  }

  /**
   * Fetch Active Configuration and Connection Status for Admin Settings view
   */
  public getConfigStatus(): ServiceNowConfigStatus {
    const instance = process.env.SERVICENOW_INSTANCE || "https://dev278436.service-now.com";
    return {
      instanceUrl: instance,
      connectionStatus: this.connectionStatus,
      authenticationStatus: this.authenticationStatus,
      lastSyncTime: this.lastSyncTime,
      healthStatus: this.healthStatus,
    };
  }
}

export const serviceNowService = new ServiceNowService();
