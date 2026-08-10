import { PrismaClient } from "@prisma/client";
import bcryptjs from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting seeding process...");

  // Clear existing records to ensure idempotent seed
  await prisma.predictionHistory.deleteMany();
  await prisma.facultyAnalytics.deleteMany();
  await prisma.workloadAnalysis.deleteMany();
  await prisma.burnoutScore.deleteMany();
  await prisma.aIRecommendation.deleteMany();
  await prisma.serviceNowTicket.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.event.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.patent.deleteMany();
  await prisma.researchPaper.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.timetable.deleteMany();
  await prisma.leaveApproval.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.workload.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.facultyProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();

  console.log("All existing tables cleared.");

  const bcryptHash = bcryptjs.hashSync("Password123", 10);

  // 1. Departments
  const depts = [
    { id: "dept-cs", name: "Computer Science & Engineering", code: "CSE", description: "Focus on software engineering, cloud computing, algorithms, and AI systems." },
    { id: "dept-aiml", name: "Artificial Intelligence & Machine Learning", code: "AI & ML", description: "Focus on artificial neural networks, computer vision, natural language processing, and robotics." },
    { id: "dept-ds", name: "Data Science", code: "DS", description: "Focus on big data technologies, predictive modeling, statistical research, and visualization." },
    { id: "dept-it", name: "Information Technology", code: "IT", description: "Focus on web technology frameworks, cyber security, mobile computing, and cloud systems." },
    { id: "dept-ece", name: "Electronics & Communication Engineering", code: "ECE", description: "Focus on VLSI design technology, digital signals, embedded systems, and communications." },
    { id: "dept-ee", name: "Electrical & Electronics Engineering", code: "EEE", description: "Focus on electrical circuits, power grids, machines, control systems, and renewable energy." },
    { id: "dept-me", name: "Mechanical Engineering", code: "ME", description: "Focus on thermodynamics, material strength, mechanical dynamics, robotics, and CAD/CAM." },
    { id: "dept-ce", name: "Civil Engineering", code: "CE", description: "Focus on structural analysis, concrete structures, environmental systems, and surveying." },
    { id: "dept-mba", name: "Master of Business Administration", code: "MBA", description: "Focus on financial operations, human resources, strategic marketing, and business administration." },
    { id: "dept-mca", name: "Master of Computer Applications", code: "MCA", description: "Focus on enterprise Java development, databases, agile software development, and cloud services." }
  ];

  const dbDepts = [];
  for (const dept of depts) {
    const dbDept = await prisma.department.create({
      data: {
        id: dept.id,
        name: dept.name,
        code: dept.code,
        description: dept.description,
        status: "ACTIVE"
      }
    });
    dbDepts.push(dbDept);
  }
  console.log("Departments created:", dbDepts.length);

  // 2. Administrators & Principal
  const adminUser = await prisma.user.create({
    data: {
      id: "user-admin",
      email: "admin@necn.edu.in",
      passwordHash: bcryptHash,
      name: "NECN Admin",
      role: "ADMIN",
      isActive: true
    }
  });

  const principalUser = await prisma.user.create({
    data: {
      id: "user-principal",
      email: "principal@necn.edu.in",
      passwordHash: bcryptHash,
      name: "Dr. G. Srinivasulu Reddy",
      role: "PRINCIPAL",
      isActive: true
    }
  });

  const actingPrincipalUser = await prisma.user.create({
    data: {
      id: "user-principal-acting",
      email: "principal.acting@necn.edu.in",
      passwordHash: bcryptHash,
      name: "Dr. A. V. S. Prasad",
      role: "PRINCIPAL",
      isActive: true
    }
  });
  console.log("Core Admin/Principal users created");

  // 3. Heads of Department (5 core departments requested: CSE, ECE, EEE, Mechanical, Civil)
  // Let's seed all 10 HODs to be perfectly compatible with existing department records
  const hodDetails: Record<string, { name: string; email: string; userId: string; profId: string; qual: string; spec: string; deptId: string }> = {
    "CSE": { name: "Dr. K. Raghavan", email: "hod.cse@necn.edu.in", userId: "user-hod-cs", profId: "prof-turing", qual: "Ph.D. in Computer Science", spec: "Distributed Systems & Cryptography", deptId: "dept-cs" },
    "AI & ML": { name: "Dr. P. Srinivas", email: "hod.aiml@necn.edu.in", userId: "user-hod-aiml", profId: "prof-aiml-hod", qual: "Ph.D. in AI/ML", spec: "Deep Learning & Intelligent Systems", deptId: "dept-aiml" },
    "DS": { name: "Dr. G. Lakshmi", email: "hod.ds@necn.edu.in", userId: "user-hod-ds", profId: "prof-ds-hod", qual: "Ph.D. in Statistics", spec: "Big Data predictive analytics", deptId: "dept-ds" },
    "IT": { name: "Dr. M. Sreenivasulu", email: "hod.it@necn.edu.in", userId: "user-hod-it", profId: "prof-it-hod", qual: "Ph.D. in Information Technology", spec: "Cyber Forensic Audits", deptId: "dept-it" },
    "ECE": { name: "Dr. V. Sailaja", email: "hod.ece@necn.edu.in", userId: "user-hod-ece", profId: "prof-ece-hod", qual: "Ph.D. in VLSI Technology", spec: "VLSI Digital Design", deptId: "dept-ece" },
    "EEE": { name: "Dr. B. Prasad", email: "hod.eee@necn.edu.in", userId: "user-hod-ee", profId: "prof-eee-hod", qual: "Ph.D. in Electrical Engineering", spec: "Grid Systems Optimization", deptId: "dept-ee" },
    "ME": { name: "Dr. T. Venkata Krishna", email: "hod.me@necn.edu.in", userId: "user-hod-me", profId: "prof-me-hod", qual: "Ph.D. in Robotics", spec: "CAD/CAM Systems", deptId: "dept-me" },
    "CE": { name: "Dr. S. K. Alisha", email: "hod.ce@necn.edu.in", userId: "user-hod-ce", profId: "prof-ce-hod", qual: "Ph.D. in Structural Engineering", spec: "Seismic Design Mechanics", deptId: "dept-ce" },
    "MBA": { name: "Dr. R. Varalakshmi", email: "hod.mba@necn.edu.in", userId: "user-hod-mba", profId: "prof-mba-hod", qual: "Ph.D. in Business Administration", spec: "Organizational Strategic Behavior", deptId: "dept-mba" },
    "MCA": { name: "Dr. C. Rajendra", email: "hod.mca@necn.edu.in", userId: "user-hod-mca", profId: "prof-mca-hod", qual: "Ph.D. in Systems Engineering", spec: "Enterprise Database Architecture", deptId: "dept-mca" }
  };

  const hodUsers = [];
  const profilesByDept: Record<string, string[]> = {};

  for (const [code, details] of Object.entries(hodDetails)) {
    profilesByDept[details.deptId] = [];

    // Create HOD user
    const hodUser = await prisma.user.create({
      data: {
        id: details.userId,
        email: details.email,
        passwordHash: bcryptHash,
        name: details.name,
        role: "HOD",
        departmentId: details.deptId,
        isActive: true
      }
    });

    // Create HOD profile
    const hodProfile = await prisma.facultyProfile.create({
      data: {
        id: details.profId,
        userId: details.userId,
        designation: "Professor & HOD",
        qualification: details.qual,
        specialization: details.spec,
        dateOfJoining: "2018-06-15",
        bio: `Specializing in ${details.spec}, academic research, and engineering program management.`,
        phone: `+91-98480-12345`,
        employeeId: `EMP-${code.replace(/[^a-zA-Z0-9]/g, "")}-HOD`,
        experience: 18,
        burnoutScore: 24,
        attritionRisk: "Low",
        status: "ACTIVE"
      }
    });

    // Update Department table's HOD connection
    await prisma.department.update({
      where: { id: details.deptId },
      data: { hodUserId: details.userId }
    });

    hodUsers.push(hodUser);
    profilesByDept[details.deptId].push(hodProfile.id);
  }
  console.log("HOD users and profiles created successfully.");

  // Indian names generators for generic faculty members
  const indianFirstNames = [
    "Rajesh", "Srinivas", "Venkatesh", "Prasad", "Raman", "Vijay", "Anil", "Sunil", "Kiran", "Suresh",
    "Satish", "Ravi", "Chandra", "Bhaskar", "Murthy", "Krishna", "Hari", "Madhav", "Lakshmi", "Priya",
    "Radha", "Sandhya", "Deepika", "Sarada", "Vani", "Sailaja", "Anjali", "Geetha", "Roopa", "Swathi",
    "Amit", "Rohan", "Sanjay", "Mahesh", "Dinesh", "Ganesh", "Naresh", "Vikram", "Arjun", "Karthik"
  ];
  const indianLastNames = [
    "Reddy", "Rao", "Prasad", "Sarma", "Murthy", "Kumar", "Srinivas", "Nair", "Chowdary", "Naidu",
    "Pillai", "Shastri", "Patel", "Joshi", "Verma", "Gupta", "Das", "Sen", "Sharma", "Babu"
  ];

  // 4. Generate 8-10 Faculty members for EVERY department
  // Let's generate exactly 9 faculty members for each department (to have exactly 10 academic profiles total per department including HOD)
  for (const dept of depts) {
    const code = dept.code;
    const deptId = dept.id;

    for (let fIdx = 1; fIdx <= 9; fIdx++) {
      let fUserId = "";
      let fProfileId = "";
      let fName = "";
      let fUserEmail = "";
      let designation = "Assistant Professor";
      let experience = 4 + (fIdx % 5);
      let qualification = `M.Tech in ${code}`;
      let specialization = "";
      let burnoutScore = 20 + ((fIdx * 13) % 45); // 20 - 65 range

      // Preserve specific core faculty members requested by app logic
      if (code === "CSE" && fIdx === 1) {
        fUserId = "user-faculty-grace";
        fProfileId = "prof-hopper";
        fName = "Prof. G. Sailaja";
        fUserEmail = "faculty.cse.1@necn.edu.in";
        designation = "Associate Professor";
        qualification = "Ph.D. in Computer Science";
        specialization = "Compiler Design, Programming Languages";
        experience = 14;
        burnoutScore = 48;
      } else if (code === "CSE" && fIdx === 2) {
        fUserId = "user-faculty-john";
        fProfileId = "prof-john";
        fName = "Dr. J. Venkatesh";
        fUserEmail = "faculty.cse.2@necn.edu.in";
        designation = "Assistant Professor";
        qualification = "Ph.D. in Applied Mathematics";
        specialization = "Machine Learning & Advanced Security";
        experience = 8;
        burnoutScore = 82; // critical burnout for workflow demonstration
      } else if (code === "EEE" && fIdx === 1) {
        fUserId = "user-faculty-richard";
        fProfileId = "prof-feynman";
        fName = "Prof. R. P. Sarma";
        fUserEmail = "faculty.eee.1@necn.edu.in";
        designation = "Professor";
        qualification = "Ph.D. in Renewable Energy Systems";
        specialization = "Solar Integrations & Power Circuits";
        experience = 18;
        burnoutScore = 18;
      } else {
        // Generate name and email programmatically with realistic Indian names
        const cleanCode = code.replace(/[^a-zA-Z]/g, "").toLowerCase();
        fUserId = `user-faculty-${cleanCode}-${fIdx}`;
        fProfileId = `prof-${cleanCode}-${fIdx}`;
        fUserEmail = `faculty.${cleanCode}.${fIdx}@necn.edu.in`;

        const first = indianFirstNames[(cleanCode.charCodeAt(0) * 11 + fIdx * 7) % indianFirstNames.length];
        const last = indianLastNames[(cleanCode.charCodeAt(cleanCode.length - 1) * 9 + fIdx * 13) % indianLastNames.length];
        const isDr = fIdx <= 3 && (cleanCode !== "mba" && cleanCode !== "mca");
        fName = `${isDr ? "Dr." : "Prof."} ${first} ${last}`;

        if (fIdx <= 2) {
          designation = "Associate Professor";
          qualification = `Ph.D. in ${code}`;
          experience = 10 + (fIdx % 4);
        } else if (fIdx === 3) {
          designation = "Senior Assistant Professor";
          experience = 8;
        }

        if (code === "MBA") {
          qualification = designation === "Associate Professor" ? "MBA, Ph.D." : "MBA";
        } else if (code === "MCA") {
          qualification = designation === "Associate Professor" ? "MCA, Ph.D." : "MCA";
        }

        const specs = [
          "Advanced Networking", "Data Structures", "Web Application Architectures",
          "VLSI Chip Fabrications", "Digital Image Processing", "Thermodynamics Lab",
          "Geotechnical Foundation Engineering", "Financial Asset Valuation", "Human Resource Dynamics",
          "Object Oriented Designs", "Power Distribution Systems", "Fluid Mechanics Simulations"
        ];
        specialization = specs[(fIdx * 3) % specs.length];
      }

      // Create faculty user
      await prisma.user.create({
        data: {
          id: fUserId,
          email: fUserEmail,
          passwordHash: bcryptHash,
          name: fName,
          role: "FACULTY",
          departmentId: deptId,
          isActive: true
        }
      });

      // Create faculty profile
      await prisma.facultyProfile.create({
        data: {
          id: fProfileId,
          userId: fUserId,
          designation,
          qualification,
          specialization,
          dateOfJoining: `2021-0${(fIdx % 9) + 1}-10`,
          bio: `Dedicated engineering scholar teaching ${specialization} with ${experience} years of collegiate experience.`,
          phone: `+91-94410-${fIdx}0999`,
          employeeId: `EMP-${code.replace(/[^a-zA-Z0-9]/g, "")}-${100 + fIdx}`,
          experience,
          burnoutScore,
          attritionRisk: burnoutScore >= 75 ? "High" : (burnoutScore >= 45 ? "Medium" : "Low"),
          status: "ACTIVE"
        }
      });

      profilesByDept[deptId].push(fProfileId);
    }
  }
  console.log("Faculty users and profiles created successfully.");

  // 5. Generate Staff Members (Library, Examination Cell, Office Administration, Accounts, IT Support)
  const staffMembers = [
    { id: "user-staff", email: "staff@necn.edu.in", name: "S. Varadarajan", title: "Administrative Officer", dept: "Office Administration" },
    { id: "user-staff-exam", email: "exam.cell@necn.edu.in", name: "M. Harinath", title: "Controller of Examinations", dept: "Examination Cell" },
    { id: "user-staff-library", email: "library@necn.edu.in", name: "K. Venkataiah", title: "Chief Librarian", dept: "Library" },
    { id: "user-staff-placement", email: "placement@necn.edu.in", name: "T. Murali Mohan", title: "Training & Placement Officer", dept: "Placement Cell" },
    { id: "user-staff-accounts", email: "accounts@necn.edu.in", name: "A. Ramana Murthy", title: "Senior Accounts Executive", dept: "Accounts" },
    { id: "user-staff-it", email: "it.support@necn.edu.in", name: "P. Murali Krishna", title: "IT Systems Manager", dept: "IT Support" }
  ];

  for (const st of staffMembers) {
    await prisma.user.create({
      data: {
        id: st.id,
        email: st.email,
        passwordHash: bcryptHash,
        name: st.name,
        role: "STAFF",
        isActive: true
      }
    });
  }
  console.log("Staff members created successfully.");

  // 6. Seed Subjects (8 per department = 80 subjects total)
  const departmentSubjectsList: Record<string, { name: string; code: string }[]> = {
    "CSE": [
      { name: "Introduction to Computer Science", code: "CS101" },
      { name: "Compiler Design & Construction", code: "CS202" },
      { name: "Artificial Intelligence & Neural Networks", code: "CS303" },
      { name: "Theory of Automata & Languages", code: "CS404" },
      { name: "Database Management Systems", code: "CS205" },
      { name: "Computer Networks", code: "CS306" },
      { name: "Operating Systems", code: "CS207" },
      { name: "Design & Analysis of Algorithms", code: "CS208" }
    ],
    "AI & ML": [
      { name: "Foundations of AI & ML", code: "AI101" },
      { name: "Deep Learning & Neural Networks", code: "AI202" },
      { name: "Computer Vision & Applications", code: "AI303" },
      { name: "Natural Language Processing", code: "AI404" },
      { name: "Reinforcement Learning", code: "AI305" },
      { name: "Python for Machine Learning", code: "AI106" },
      { name: "Machine Learning Optimization", code: "AI207" },
      { name: "AI Ethics & Intelligent Systems", code: "AI408" }
    ],
    "DS": [
      { name: "Introduction to Data Science", code: "DS101" },
      { name: "Predictive Analytics & Modelling", code: "DS202" },
      { name: "Big Data Technologies", code: "DS303" },
      { name: "Applied Statistical Methods", code: "DS204" },
      { name: "Data Visualization & Analytics", code: "DS305" },
      { name: "Data Warehousing & Mining", code: "DS206" },
      { name: "R Programming for Data Science", code: "DS107" },
      { name: "Time Series Analysis", code: "DS408" }
    ],
    "IT": [
      { name: "Web Technologies & Frameworks", code: "IT101" },
      { name: "Cloud Computing & Architecture", code: "IT202" },
      { name: "Information & Cyber Security", code: "IT303" },
      { name: "Software Engineering & Agile", code: "IT204" },
      { name: "Distributed Systems & Networks", code: "IT305" },
      { name: "Object Oriented Programming", code: "IT106" },
      { name: "Mobile Application Development", code: "IT307" },
      { name: "Internet of Things Solutions", code: "IT408" }
    ],
    "ECE": [
      { name: "Basic Electronic Devices & Circuits", code: "EC101" },
      { name: "Digital Signal Processing", code: "EC202" },
      { name: "Microprocessors & Microcontrollers", code: "EC303" },
      { name: "VLSI Design & Technology", code: "EC404" },
      { name: "Analog & Digital Communications", code: "EC205" },
      { name: "Electromagnetic Waves & Antennas", code: "EC306" },
      { name: "Embedded Systems Development", code: "EC307" },
      { name: "Satellite Communication Systems", code: "EC408" }
    ],
    "EEE": [
      { name: "Basic Electrical Circuit Analysis", code: "EE101" },
      { name: "Power Systems & Grid Analytics", code: "EE202" },
      { name: "Electrical Machines & Control", code: "EE303" },
      { name: "Power Electronics & Converters", code: "EE204" },
      { name: "Control Systems Engineering", code: "EE305" },
      { name: "Renewable Energy Sources", code: "EE406" },
      { name: "Smart Grid Technologies", code: "EE407" },
      { name: "Electrical Measurements Lab", code: "EE108" }
    ],
    "ME": [
      { name: "Engineering Thermodynamics", code: "ME101" },
      { name: "Strength of Materials & Mechanics", code: "ME202" },
      { name: "Fluid Mechanics & Hydraulic Machinery", code: "ME303" },
      { name: "Kinematics & Dynamics of Machinery", code: "ME204" },
      { name: "CAD/CAM & Digital Manufacturing", code: "ME305" },
      { name: "Automobile Engineering Systems", code: "ME406" },
      { name: "Heat & Mass Transfer", code: "ME307" },
      { name: "Refrigeration & Air Conditioning", code: "ME408" }
    ],
    "CE": [
      { name: "Structural Analysis & Design", code: "CE101" },
      { name: "Concrete Technology & Structures", code: "CE202" },
      { name: "Fluid Mechanics for Civil Engineers", code: "CE203" },
      { name: "Environmental Engineering Systems", code: "CE304" },
      { name: "Geotechnical Engineering Foundations", code: "CE305" },
      { name: "Surveying & Geomatics", code: "CE106" },
      { name: "Transportation Engineering", code: "CE307" },
      { name: "Hydrology & Water Resources", code: "CE408" }
    ],
    "MBA": [
      { name: "Financial Management & Accounting", code: "MB101" },
      { name: "Human Resource Management & Org", code: "MB102" },
      { name: "Marketing Management & Strategy", code: "MB201" },
      { name: "Strategic Management & Governance", code: "MB202" },
      { name: "Managerial Economics", code: "MB103" },
      { name: "Operations Management & Logistics", code: "MB204" },
      { name: "Business Analytics & Excel", code: "MB105" },
      { name: "Entrepreneurship & Innovation", code: "MB206" }
    ],
    "MCA": [
      { name: "Java Programming & OOP", code: "MC101" },
      { name: "Database Systems & SQL Lab", code: "MC102" },
      { name: "Software Project Management", code: "MC201" },
      { name: "Cloud Services & AWS", code: "MC202" },
      { name: "Web Application Architecture", code: "MC103" },
      { name: "Data Structures in C++", code: "MC104" },
      { name: "Mathematical Foundations for MCA", code: "MC105" },
      { name: "Mobile Computing & Android", code: "MC206" }
    ]
  };

  const subjects = [];
  const workloads = [];

  for (const dept of depts) {
    const list = departmentSubjectsList[dept.code] || [];
    const deptProfiles = profilesByDept[dept.id] || [];

    let sIdx = 0;
    for (const sub of list) {
      const assignedProfileId = deptProfiles[sIdx % deptProfiles.length];
      const cleanDeptCode = dept.code.replace(/[^a-zA-Z]/g, "").toLowerCase();
      const subId = `sub-${cleanDeptCode}-${sIdx + 1}`;

      const subjectRecord = await prisma.subject.create({
        data: {
          id: subId,
          name: sub.name,
          code: sub.code,
          departmentId: dept.id,
          credits: sIdx % 2 === 0 ? 4 : 3,
          contactHours: sIdx % 2 === 0 ? 4 : 3,
          semester: sIdx + 1,
          theoryHours: 3,
          labHours: sIdx % 3 === 0 ? 3 : 0,
          assignedFacultyId: assignedProfileId
        }
      });
      subjects.push(subjectRecord);

      // Create workloads
      let hoursPerWeek = (subjectRecord.theoryHours || 3) + (subjectRecord.labHours || 0);
      let workloadId = `work-${cleanDeptCode}-${sIdx + 1}`;
      let workloadType = subjectRecord.labHours && subjectRecord.labHours > 0 ? "LAB" : "LECTURE";

      // Override for specific demo items to keep exact workload distributions
      if (assignedProfileId === "prof-john" && sub.code === "CS303") {
        hoursPerWeek = 12;
        workloadType = "LECTURE";
        workloadId = "work-3";
      } else if (assignedProfileId === "prof-john" && sub.code === "CS101") {
        hoursPerWeek = 8;
        workloadType = "LAB";
        workloadId = "work-4";
      } else if (assignedProfileId === "prof-turing" && sub.code === "CS404") {
        hoursPerWeek = 6;
        workloadType = "LECTURE";
        workloadId = "work-1";
      } else if (assignedProfileId === "prof-hopper" && sub.code === "CS202") {
        hoursPerWeek = 9;
        workloadType = "LECTURE";
        workloadId = "work-2";
      } else if (assignedProfileId === "prof-feynman" && sub.code === "EE301") {
        hoursPerWeek = 6;
        workloadType = "LECTURE";
        workloadId = "work-5";
      }

      const workloadRecord = await prisma.workload.create({
        data: {
          id: workloadId,
          facultyProfileId: assignedProfileId,
          subjectId: subId,
          term: "Fall 2026",
          hoursPerWeek,
          type: workloadType
        }
      });
      workloads.push(workloadRecord);

      sIdx++;
    }
  }
  console.log("Subjects and Workloads created successfully.");

  // 7. Seed Leave Requests
  const leaveRequests = [
    {
      id: "leave-1",
      facultyProfileId: "prof-john",
      startDate: "2026-07-15",
      endDate: "2026-07-20",
      reason: "Medical health rest and checkup.",
      type: "SICK",
      status: "PENDING"
    },
    {
      id: "leave-2",
      facultyProfileId: "prof-hopper",
      startDate: "2026-06-10",
      endDate: "2026-06-12",
      reason: "Compiler design standards conference.",
      type: "DUTY_LEAVE",
      status: "APPROVED"
    },
    {
      id: "leave-3",
      facultyProfileId: "prof-aiml-hod",
      startDate: "2026-07-22",
      endDate: "2026-07-25",
      reason: "Attending international AI/ML research symposium.",
      type: "DUTY_LEAVE",
      status: "PENDING"
    }
  ];

  for (const lr of leaveRequests) {
    await prisma.leaveRequest.create({
      data: lr
    });
  }

  // Seed Leave Approvals
  await prisma.leaveApproval.create({
    data: {
      id: "appr-1",
      leaveRequestId: "leave-2",
      approverUserId: "user-hod-cs",
      status: "APPROVED",
      comments: "Approved. Please coordinate substitutes.",
      approvedAt: new Date("2026-05-16T14:22:00.000Z")
    }
  });
  console.log("Leave requests and approvals created successfully.");

  // 8. Seed Timetables
  const timetables = [
    { id: "time-1", subjectId: "sub-cse-4", facultyProfileId: "prof-turing", departmentId: "dept-cs", semester: 4, dayOfWeek: "MONDAY", startTime: "09:00", endTime: "11:00", timeSlot: "09:00 - 11:00", roomNumber: "Seminar Hall A" },
    { id: "time-2", subjectId: "sub-cse-2", facultyProfileId: "prof-hopper", departmentId: "dept-cs", semester: 2, dayOfWeek: "TUESDAY", startTime: "10:00", endTime: "12:00", timeSlot: "10:00 - 12:00", roomNumber: "Lab 3" },
    { id: "time-3", subjectId: "sub-cse-3", facultyProfileId: "prof-john", departmentId: "dept-cs", semester: 6, dayOfWeek: "WEDNESDAY", startTime: "13:00", endTime: "15:00", timeSlot: "13:00 - 15:00", roomNumber: "Classroom 402" },
    { id: "time-4", subjectId: "sub-cse-1", facultyProfileId: "prof-john", departmentId: "dept-cs", semester: 1, dayOfWeek: "THURSDAY", startTime: "14:00", endTime: "16:00", timeSlot: "14:00 - 16:00", roomNumber: "CS Main Lab" },
    { id: "time-5", subjectId: "sub-eee-6", facultyProfileId: "prof-feynman", departmentId: "dept-ee", semester: 5, dayOfWeek: "FRIDAY", startTime: "11:00", endTime: "13:00", timeSlot: "11:00 - 13:00", roomNumber: "Electrical Block A" }
  ];

  for (const tt of timetables) {
    await prisma.timetable.create({
      data: tt
    });
  }

  // Programmatically generate a few more timetables to keep other departments seeded
  const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
  let dIdx = 0;
  for (const dept of depts) {
    if (dept.id !== "dept-cs" && dept.id !== "dept-ee") {
      const dProfiles = profilesByDept[dept.id] || [];
      const dSubs = subjects.filter(s => s.departmentId === dept.id);

      for (let sIdx = 0; sIdx < 3; sIdx++) {
        const profileId = dProfiles[sIdx % dProfiles.length];
        const sub = dSubs[sIdx % dSubs.length];
        if (sub && profileId) {
          await prisma.timetable.create({
            data: {
              id: `time-${dept.code.replace(/[^a-zA-Z]/g, "").toLowerCase()}-${sIdx + 1}`,
              subjectId: sub.id,
              facultyProfileId: profileId,
              departmentId: dept.id,
              semester: sIdx + 1,
              dayOfWeek: days[(dIdx + sIdx) % days.length],
              startTime: sIdx === 0 ? "09:00" : (sIdx === 1 ? "11:00" : "14:00"),
              endTime: sIdx === 0 ? "11:00" : (sIdx === 1 ? "13:00" : "16:00"),
              timeSlot: sIdx === 0 ? "09:00 - 11:00" : (sIdx === 1 ? "11:00 - 13:00" : "14:00 - 16:00"),
              roomNumber: `${dept.code} Room ${101 + sIdx}`
            }
          });
        }
      }
    }
    dIdx++;
  }
  console.log("Timetables seeded successfully.");

  // 9. Seed Attendance
  const attendances = [
    { id: "att-1", timetableId: "time-1", facultyProfileId: "prof-turing", date: "2026-06-22", session: "Morning", status: "PRESENT", comments: "Arrived early" },
    { id: "att-2", timetableId: "time-2", facultyProfileId: "prof-hopper", date: "2026-06-23", session: "Morning", status: "PRESENT", comments: "" },
    { id: "att-3", timetableId: "time-3", facultyProfileId: "prof-john", date: "2026-06-24", session: "Afternoon", status: "PRESENT", comments: "" },
    { id: "att-4", timetableId: "time-4", facultyProfileId: "prof-john", date: "2026-06-25", session: "Afternoon", status: "PRESENT", comments: "" }
  ];

  for (const att of attendances) {
    await prisma.attendance.create({
      data: att
    });
  }
  console.log("Attendance records seeded successfully.");

  // 10. Seed Research Papers
  const papers = [
    {
      id: "paper-1",
      facultyProfileId: "prof-turing",
      title: "Decentralized Byzantine Consensus and Cryptographic Computing Over Ad-Hoc Mesh Networks",
      authors: "Dr. K. Raghavan, Dr. P. Srinivas",
      journal: "IEEE Transactions on Information Forensics and Security",
      publicationDate: "2023-11-12",
      doi: "10.1112/ieee-tifs.2023.230",
      scopusIndexed: true,
      sci: true,
      ugcCare: true,
      citations: 1850,
      impactFactor: 4.8,
      researchArea: "Distributed Systems & Security",
      status: "PUBLISHED"
    },
    {
      id: "paper-2",
      facultyProfileId: "prof-john",
      title: "Mathematical Foundations of Artificial General Intelligence and Self-Organization",
      authors: "Dr. J. Venkatesh, Dr. K. Raghavan",
      journal: "ACM Computing Surveys",
      publicationDate: "2025-04-18",
      doi: "10.1145/3819283",
      scopusIndexed: true,
      sci: true,
      ugcCare: true,
      citations: 145,
      impactFactor: 12.5,
      researchArea: "Artificial Intelligence",
      status: "PUBLISHED"
    },
    {
      id: "paper-3",
      facultyProfileId: "prof-hopper",
      title: "Standardization of Multi-Core Portability and Low-Overhead LLVM Compiler Code Generation",
      authors: "Prof. G. Sailaja",
      journal: "Communications of the ACM",
      publicationDate: "2024-08-15",
      doi: "10.1145/1009283",
      scopusIndexed: true,
      sci: true,
      ugcCare: true,
      citations: 88,
      impactFactor: 8.2,
      researchArea: "Software Engineering",
      status: "PUBLISHED"
    },
    {
      id: "paper-4",
      facultyProfileId: "prof-feynman",
      title: "Quantum Simulation of Physical Networks using Digital Grid Controllers",
      authors: "Prof. R. P. Sarma",
      journal: "International Journal of Theoretical Physics",
      publicationDate: "2024-05-10",
      doi: "10.1007/BF02650179",
      scopusIndexed: true,
      sci: true,
      ugcCare: true,
      citations: 620,
      impactFactor: 6.5,
      researchArea: "Power Grid Simulation",
      status: "PUBLISHED"
    }
  ];

  for (const pap of papers) {
    await prisma.researchPaper.create({
      data: pap
    });
  }

  // Generate generic papers for other HODs
  for (const dept of depts) {
    if (dept.id !== "dept-cs" && dept.id !== "dept-ee") {
      const hDetails = hodDetails[dept.code];
      if (hDetails) {
        await prisma.researchPaper.create({
          data: {
            id: `paper-generated-${dept.code.replace(/[^a-zA-Z]/g, "").toLowerCase()}`,
            facultyProfileId: hDetails.profId,
            title: `Advancements and Strategic Applications of ${dept.name} in Modern Systems`,
            authors: hDetails.name,
            journal: "National Engineering Journal of India",
            publicationDate: "2025-02-14",
            doi: `10.1016/nej.${dept.code.toLowerCase()}.2025`,
            scopusIndexed: true,
            sci: false,
            ugcCare: true,
            citations: 15,
            impactFactor: 2.1,
            researchArea: `${dept.code} Frameworks`,
            status: "PUBLISHED"
          }
        });
      }
    }
  }
  console.log("Research papers seeded successfully.");

  // 11. Seed Patents
  const patents = [
    {
      id: "pat-1",
      facultyProfileId: "prof-hopper",
      title: "LLVM Compiler Optimizer For Low-Power Embedded System Architectures",
      patentNumber: "IN-2024-001239A1",
      applicationNumber: "IN-2024-001239A1",
      filingDate: "2024-03-12",
      publishedDate: "2024-09-15",
      grantedDate: "2025-11-20",
      status: "GRANTED",
      inventors: "Prof. G. Sailaja",
      technologyArea: "Compiler Design & Optimization",
      organization: "Narayana Engineering College",
      description: "A method and apparatus for compiling higher-level source statements into energy efficient machine instructions."
    },
    {
      id: "pat-2",
      facultyProfileId: "prof-john",
      title: "Distributed Shared Memory Address Bus Optimization for Multi-core Microchips",
      patentNumber: "IN-2025-009823B2",
      applicationNumber: "IN-2025-009823B2",
      filingDate: "2025-01-10",
      publishedDate: "2025-07-20",
      grantedDate: "2026-03-15",
      status: "GRANTED",
      inventors: "Dr. J. Venkatesh",
      technologyArea: "Computer Architectures",
      organization: "Narayana Engineering College",
      description: "Electronic digital microcomputer with optimized memory caching and shared address pipeline routing."
    },
    {
      id: "pat-3",
      facultyProfileId: "prof-turing",
      title: "Biochemical Pattern Generator Simulation Engine for Morphogenesis Modelling",
      patentNumber: "IN-2025-081723A1",
      applicationNumber: "IN-2025-081723A1",
      filingDate: "2025-05-18",
      publishedDate: "2025-11-18",
      status: "PUBLISHED",
      inventors: "Dr. K. Raghavan",
      technologyArea: "Bio-Computational Modelling",
      organization: "Narayana Engineering College",
      description: "Simulation logic modeling complex tissue formations with chemical reactive-diffusion differential analysis."
    }
  ];

  for (const pat of patents) {
    await prisma.patent.create({
      data: pat
    });
  }
  console.log("Patents seeded successfully.");

  // 12. Seed Notifications
  const notifications = [
    { id: "not-1", userId: "user-hod-cs", message: "New leave request received from Dr. J. Venkatesh.", type: "URGENT", isRead: false },
    { id: "not-2", userId: "user-faculty-john", message: "AI recommendation updated: Burnout Risk high. Review schedule.", type: "WARNING", isRead: false }
  ];

  for (const notif of notifications) {
    await prisma.notification.create({
      data: notif
    });
  }

  // 13. Seed Announcements
  const announcements = [
    {
      id: "ann-1",
      title: "Narayana Engineering College Quality Accreditation Prep Audit",
      content: "The annual NECN institutional quality audit and NBA accreditation reviews are scheduled for August 15. All HODs are requested to verify their department's publication and patents history in the system by July 10.",
      createdByUserId: "user-principal",
      targetRoles: "HOD,ADMIN"
    },
    {
      id: "ann-2",
      title: "NECN Faculty Admin Portal Goes Live",
      content: "All departments can now utilize the automated Burnout-Aware AI Timetable optimizer, substitute recommendations, and track leave requests directly in their dashboards.",
      createdByUserId: "user-admin",
      targetRoles: ""
    }
  ];

  for (const ann of announcements) {
    await prisma.announcement.create({
      data: ann
    });
  }

  // 14. Seed Events
  await prisma.event.create({
    data: {
      id: "eve-1",
      title: "NECN Departmental Research Review Meet",
      description: "CSE Research Committee meeting to evaluate submitted and reviewed journals and patent filings for NBA files.",
      startDate: "2026-07-05T14:00:00.000Z",
      endDate: "2026-07-05T16:00:00.000Z",
      location: "Seminar Room CSE-B Block",
      createdByUserId: "user-hod-cs"
    }
  });

  // 15. Seed Audit Logs
  await prisma.auditLog.create({
    data: {
      id: "audit-1",
      userId: "user-admin",
      userName: "NECN Admin",
      userRole: "ADMIN",
      action: "DATABASE_INITIALIZE",
      description: "Seeded and successfully structured core Narayana Engineering College (NECN) SQLite database using Prisma ORM.",
      ipAddress: "127.0.0.1"
    }
  });

  // 16. Seed ServiceNow Tickets
  const serviceNowTickets = [
    {
      id: "sn-1",
      ticketNumber: "INC011039",
      submitterUserId: "user-faculty-john",
      submitterName: "Dr. J. Venkatesh",
      title: "Smart Classroom Projector Signal Error in CSE Block Room 402",
      description: "The HDMI connection of the projector in Block A Room 402 has a continuous signal dropout. This interrupts the AI/ML laboratory lectures.",
      priority: "MEDIUM",
      status: "IN_PROGRESS",
      comments: JSON.stringify([
        "System auto-routed: IT AV Support Team",
        "Technician assigned: Muralidhar Reddy. Investigating cable faults."
      ])
    },
    {
      id: "sn-2",
      ticketNumber: "REQ009832",
      submitterUserId: "user-hod-cs",
      submitterName: "Dr. K. Raghavan",
      title: "High Performance Computing GPU Allocation Request for CSE Projects",
      description: "Requesting additional priority allocation on the departmental cluster for research projects.",
      priority: "HIGH",
      status: "NEW",
      comments: JSON.stringify(["System auto-routed: Admin infrastructure management"])
    }
  ];

  for (const ticket of serviceNowTickets) {
    await prisma.serviceNowTicket.create({
      data: ticket
    });
  }

  // 17. Seed AI Recommendations
  const aiRecommendations = [
    {
      id: "rec-1",
      targetId: "prof-john",
      type: "BURNOUT",
      predictionValue: "High Burnout Score (82/100)",
      score: 92,
      details: "Workload allocations exceeded recommended boundaries (20 hrs/week). Rest hours below ideal limits. Leave requested is highly recommended to prevent attrition."
    },
    {
      id: "rec-2",
      targetId: "prof-john",
      type: "ATTRITION",
      predictionValue: "High Attrition Risk (85% Probability)",
      score: 85,
      details: "Correlated to sustained high workloads over 3 terms combined with deferred sabbatical and medical leaves. Suggest redistributing 6 hours of CS101 Lab."
    },
    {
      id: "rec-3",
      targetId: "leave-1",
      type: "SUBSTITUTE",
      predictionValue: "Prof. G. Sailaja recommended",
      score: 95,
      details: "Substitutes analyzed for CSE dept on Wednesdays (13:00-15:00) and Thursdays (14:00-16:00). G. Sailaja has CS101 compatibility (98% match, 0 conflicting sessions). Prof. R. P. Sarma is available for secondary overlap."
    }
  ];

  for (const rec of aiRecommendations) {
    await prisma.aIRecommendation.create({
      data: rec
    });
  }

  // 18. Seed Burnout Scores
  await prisma.burnoutScore.create({
    data: {
      id: "bo-1",
      facultyProfileId: "prof-john",
      score: 82,
      riskLevel: "CRITICAL",
      riskFactors: "Weekly workload of 20 hours exceeds ideal bounds, Consecutive teaching slots, Deferred sabbatical leaves",
      recommendations: "Immediate workload reduction of 4-6 hours, Approve pending SICK leave, Delegate lab sessions to an assistant"
    }
  });

  await prisma.burnoutScore.create({
    data: {
      id: "bo-2",
      facultyProfileId: "prof-hopper",
      score: 48,
      riskLevel: "MEDIUM",
      riskFactors: "9 teaching hours, Direct supervision of 2 active research modules",
      recommendations: "Monitor weekly progress, Balance scheduling on Tuesdays"
    }
  });

  // 19. Seed Workload Analysis
  await prisma.workloadAnalysis.create({
    data: {
      id: "wa-1",
      facultyProfileId: "prof-john",
      weeklyHours: 20,
      utilizationRate: 125,
      workloadScore: 88,
      overloadWarning: true,
      distribution: JSON.stringify({ theory: 12, lab: 8, research: 0, admin: 0 }),
      suggestedRedistribution: "Shift CS101 lab (8 hours) to Prof. G. Sailaja"
    }
  });

  await prisma.workloadAnalysis.create({
    data: {
      id: "wa-2",
      facultyProfileId: "prof-hopper",
      weeklyHours: 9,
      utilizationRate: 56,
      workloadScore: 45,
      overloadWarning: false,
      distribution: JSON.stringify({ theory: 9, lab: 0, research: 0, admin: 0 })
    }
  });

  // 20. Seed Faculty Analytics
  await prisma.facultyAnalytics.create({
    data: {
      id: "fa-1",
      facultyProfileId: "prof-john",
      efficiencyScore: 85,
      teachingPerformance: 92,
      researchPerformance: 78,
      attendanceScore: 98,
      overallPerformance: 88
    }
  });

  await prisma.facultyAnalytics.create({
    data: {
      id: "fa-2",
      facultyProfileId: "prof-turing",
      efficiencyScore: 95,
      teachingPerformance: 94,
      researchPerformance: 99,
      attendanceScore: 100,
      overallPerformance: 97
    }
  });

  // 21. Seed Prediction History
  await prisma.predictionHistory.create({
    data: {
      id: "ph-1",
      facultyProfileId: "prof-john",
      predictionType: "BURNOUT",
      inputValue: JSON.stringify({ hours: 20, leaves: 1 }),
      outputValue: JSON.stringify({ score: 82, riskLevel: "CRITICAL" })
    }
  });

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seeding failed with error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
