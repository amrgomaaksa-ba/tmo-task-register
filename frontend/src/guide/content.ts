/**
 * The user guide (/guide): sections with a table of contents, role shortcuts, search and questions.
 */

export interface Block {
  h?: string;
  p?: string;
  list?: string[];
  steps?: string[];
  tip?: string;
}
export interface Section {
  id: string;
  icon: 'start' | 'roles' | 'flow' | 'focal' | 'leader' | 'tmo' | 'pages' | 'bell' | 'faq';
  title: string;
  summary: string;
  blocks: Block[];
}
export interface Faq {
  q: string;
  a: string;
}
export interface Guide {
  title: string;
  lead: string;
  back: string;
  print: string;
  search: string;
  contents: string;
  iam: string;
  roles: { label: string; to: string }[];
  flowTitle: string;
  flow: { name: string; who: string }[];
  flowBack: string;
  faqTitle: string;
  noMatch: string;
  updated: string;
  sections: Section[];
  faq: Faq[];
}

const en: Guide = {
  title: 'User guide',
  lead: 'How to use the TMO Task Register: one shared register for every work group, from each group’s tasks to the consolidated Master Plan.',
  back: 'Back to the application',
  print: 'Print or save as PDF',
  search: 'Search the guide',
  contents: 'Contents',
  iam: 'I am a…',
  roles: [
    { label: 'Focal Point', to: 'focal' },
    { label: 'Team Leader', to: 'leader' },
    { label: 'TMO Officer', to: 'tmo' },
    { label: 'Viewer or member', to: 'pages' },
  ],
  flowTitle: 'The way of a task',
  flow: [
    { name: 'Draft / Needs completion', who: 'Focal Point prepares' },
    { name: 'Ready to include', who: 'Focal Point submits' },
    { name: 'Leader Approved', who: 'Leader approves' },
    { name: 'In Master Plan', who: 'TMO includes' },
  ],
  flowBack: 'Rejected by the leader or sent back by the TMO: back to the Focal Point as Needs completion, with the reason.',
  faqTitle: 'Questions',
  noMatch: 'Nothing in the guide matches your search.',
  updated: 'Guide for version 1.25',
  sections: [
    {
      id: 'start',
      icon: 'start',
      title: 'Getting started',
      summary: 'Sign in and find your way around.',
      blocks: [
        {
          h: 'Sign in',
          steps: [
            'Open the application and enter your user name and password.',
            'The first time, use the initial password your administrator gives you: the application then asks you to choose your own strong password (at least 12 characters with upper- and lower-case letters, a number and a special character) before anything else.',
            'If the email code is switched on, check your email: enter the 6-digit sign-in code you receive. It is valid for a few minutes and works once. No email? Wait 30 seconds and choose “Send a new code”.',
            'If the authenticator app is switched on: the first time, install Microsoft Authenticator or Google Authenticator on your phone, scan the QR code shown after your password, and enter the code the app shows. After that, enter the app’s current code at each sign-in (it changes every 30 seconds). New phone? Use “Authenticator app” in your account menu, or ask an administrator to reset it.',
            'You land on the Overview. The menu on the side shows only the pages your role uses.',
          ],
          tip: 'After 5 wrong passwords or codes the account is locked for 24 hours (the administrators set the number and the time); an administrator can unlock it at once. You are signed out automatically after a time without activity, and your password may have to be changed every few months.',
        },
        {
          h: 'Language and look',
          list: [
            'Your name at the top right opens your account menu: choose a theme (Light, Dark, Desert gold, Aurora night), change your password, set up your authenticator app or sign out.',
            'A new password needs at least 12 characters, with upper- and lower-case letters, a number and a special character (such as ! # % @). The form says what is missing.',
            'The amber “Under development” mark beside the page title reminds everyone that the application is still being built: features may change, and the data may be sample data.',
            'Pages work on a phone and a tablet as well as on a computer.',
          ],
        },
        {
          h: 'Your work group',
          p: 'Each person belongs to one or more work groups. The selector at the top of the menu shows the group you are looking at. You see your own group’s register in full, and of other groups only what is linked to yours.',
        },
      ],
    },
    {
      id: 'roles',
      icon: 'roles',
      title: 'Who does what',
      summary: 'The roles in each work group and across the programme.',
      blocks: [
        {
          h: 'In each work group',
          list: [
            'Focal Point: adds the group’s tasks and their activities, keeps them complete, and submits them to the leader. Edits and deletes a task only while it is Draft or Needs completion.',
            'Team Leader: approves or rejects the tasks the Focal Point submits, and the links other groups record with the group. Has full control of the group’s register and can name a delegate while away.',
            'Team Member: reads the group’s register; changes nothing.',
            'Delegate: someone the leader named for a period. Approves or rejects in the leader’s place, and does not edit.',
          ],
        },
        {
          h: 'Across the programme',
          list: [
            'TMO Officer: reads every register, includes approved tasks in the Master Plan or sends them back, and maintains the lists in Reference data.',
            'Global Viewer (for example the committee): reads every register and the Master Plan.',
            'Administrator: everything, including users, sign-in settings, backups and system issues.',
          ],
        },
      ],
    },
    {
      id: 'flow',
      icon: 'flow',
      title: 'How a task reaches the Master Plan',
      summary: 'Five statuses, three people, and a reason whenever work is returned.',
      blocks: [
        {
          steps: [
            'Draft: the Focal Point creates the task and fills it in.',
            'Needs completion: something is missing or the task was returned. The Focal Point completes it.',
            'Ready to include: the Focal Point submitted it. It waits for the leader; the Focal Point may still withdraw it to Draft.',
            'Leader Approved: the leader approved it. It waits for the TMO.',
            'In Master Plan: the TMO included it in the consolidated plan.',
          ],
        },
        {
          p: 'When the leader rejects a task, or the TMO sends it back, it returns to the Focal Point as Needs completion with the reason. Every task page shows this way as a status workflow: each step, who took it and when.',
        },
      ],
    },
    {
      id: 'focal',
      icon: 'focal',
      title: 'For Focal Points',
      summary: 'Create tasks, keep them complete, and submit them to the leader.',
      blocks: [
        {
          h: 'Add a task',
          steps: [
            'Choose “+ New task” at the top of the page.',
            'Describe the task: title, priority (Critical, High, Medium or Low; Medium until you choose), direction, main workstream and sub-objective, and its type (Direct, Enable or Support).',
            'Who it involves: the owner role, and partner groups with what you need from each. Enable and Support tasks also record what they deliver to other groups.',
            'Plan: planned start and finish. A big task gets its activities, with owners, dates and predecessors. An activity always shows the task it belongs to (its ID and name, with a link to the task).',
            'Save. The automatic check runs at once and lists anything to fix.',
          ],
        },
        {
          h: 'Submit to the leader',
          list: [
            'Open the task and fix everything the check marks as not OK (the Data quality check page lists them for the whole group).',
            'Choose “Submit to the leader”. The task becomes Ready to include and the leader is notified by the bell.',
            'Changed your mind before the leader decides? Choose “Withdraw to draft”.',
          ],
        },
        {
          h: 'When work comes back',
          p: 'A task rejected by the leader or sent back by the TMO appears under “Sent back to you” in the bell, with the reason. Open it, choose Edit, make the change and submit it again. A link the other group’s leader rejected is fixed the same way, under Edit › Who it involves.',
        },
        {
          h: 'Delete a task',
          p: 'Only while it is Draft or Needs completion. Its activities are deleted with it, and you can give a reason; the audit trail keeps a record.',
        },
      ],
    },
    {
      id: 'leader',
      icon: 'leader',
      title: 'For Team Leaders',
      summary: 'Decide on your group’s tasks and on the links with other groups.',
      blocks: [
        {
          h: 'The Leader approvals page',
          list: [
            '“Our tasks to approve”: your group’s tasks that are Ready to include. Open a task to read it and its check, then Approve or Reject.',
            '“Other groups’ tasks with us”: what other groups need from your group, or deliver to it. Approve, or Reject with a reason.',
            'Approve goes straight through. Reject asks for a reason (optional but helpful) and a confirmation.',
          ],
          tip: 'The bell shows the same items: one click opens the task with the decision buttons highlighted.',
        },
        {
          h: 'Going on leave: name a delegate',
          steps: [
            'On the Leader approvals page choose “Name a delegate”.',
            'Pick a person of your group, the first and last day (at most 90 days) and, if you like, a note.',
            'Save. The delegate is told by email and, from the first day, sees your group’s approvals in their bell and on the Leader approvals page.',
            'Back early? Choose Cancel next to the delegation: it ends at once.',
          ],
          tip: 'You keep your own rights during the delegation. Prefer someone who did not prepare the tasks.',
        },
      ],
    },
    {
      id: 'tmo',
      icon: 'tmo',
      title: 'For the TMO',
      summary: 'Build the Master Plan and keep the programme’s data in order.',
      blocks: [
        {
          h: 'TMO review',
          list: [
            'Your own page in the menu, with a count beside it: every task its work group leader approved, the longest waiting first. Each shows its plan dates, direction, partners, activities, who approved it and how many days it has waited.',
            'Filter by Ready to include, To fix first or Waiting 7+ days, or search. Include a task, send it back with a reason, or tick several tasks whose check is OK and include them at once.',
            'Below, the decisions of the last 30 days: what was included, what was sent back and why.',
          ],
        },
        {
          h: 'The Master Plan',
          list: [
            'The Master Plan page lists the Leader Approved tasks waiting for you and the tasks already in the plan, as a schedule or a Gantt timeline.',
            'Filter both views by direction, workstream, work group, lifecycle stage and priority. The lifecycle is “In Master Plan” unless you choose another stage or “All stages”; “Clear filters” shows the whole plan again. The filters are kept in the page address, so a filtered plan can be shared.',
            'Include a task, or send it back to the group with a reason (required). A task already in the plan can also be sent back.',
          ],
        },
        {
          h: 'Following the programme',
          list: [
            'Overview: readiness of every register, data quality, coverage of directions and what is coming up.',
            'Data quality check: every problem the automatic check finds, by group.',
            'Links with other groups: who needs what from whom, and what is agreed.',
            'Reference data: work groups and their leaders, directions, group members and every list.',
          ],
        },
        {
          h: 'The Management board',
          list: [
            'Management board (also for administrators and Global Viewers) holds four reports: the Board summary (headline figures, readiness, the Master Plan, links, what needs attention, every work group); the Master Plan timeline (every included task on a timeline, landscape); Work group scorecards (one page per group); and Dependencies and decisions (who depends on whom, the open links, the decisions of the last 30 days).',
            'Pick a report to see it, then Download PDF saves it in one click. Download board pack saves all four in one PDF with a cover page. Choose a work group in the side menu for that group’s own reports.',
          ],
        },
      ],
    },
    {
      id: 'pages',
      icon: 'pages',
      title: 'The pages at a glance',
      summary: 'What each page in the menu is for.',
      blocks: [
        {
          list: [
            'Overview: where the registers stand today, with charts you can click for the rows behind them, including tasks by work group, by workstream and by priority.',
            'Task Register: every task, as a list with filters (including priority) and search, or as a Gantt timeline (also full screen).',
            'Task activities: the detailed plans of big tasks, with a timeline and the workload by owner.',
            'Workload by owner: how the activities are spread over the people who own them. Filter by person, work group, role in the group, activity state, task priority, lifecycle stage and dates; see activities per owner, the monthly load (who is busy when), the load by work group, planned working days and the people without activities. Open a person to see their activities, or download the table as CSV. The filters are kept in the page address.',
            'Data quality check: the automatic check of the template’s rules.',
            'Links with other groups: a diagram of the groups around yours, and the tables of partner rows and contributions.',
            'Leader approvals: the leader’s desk (leaders, delegates, the TMO and administrators).',
            'TMO review: the Leader Approved tasks waiting for the TMO, to include or send back (the TMO and administrators).',
            'Master Plan: the consolidated plan (the TMO, administrators and viewers).',
            'Management board: four reports for the board, each saved as PDF in one click, or all as one board pack (the TMO, administrators and viewers).',
            'Audit trail: every change and decision, who, when, from where, with the values before and after.',
            'Reference data: work groups, directions, group members and the dropdown lists (the TMO and administrators).',
            'User access: accounts, their email and roles; reset a password or unlock an account (administrators). "Require new passwords…" makes everyone, or the accounts in the filtered list, choose a new password at their next sign-in (people signed in now are asked at their next action); it can be cancelled for those who have not changed yet.',
            'Usage & adoption (administrators): who is signed in now, each account\'s last sign-in and last activity, the adoption rate (end users who have signed in at least once; administrators are not counted), the people active in the last 7 and 30 days, adoption by work group and by role, and daily active people. Filter the people (signed in now, never signed in, not active for 30 days) and download the list as CSV.',
            'Project stage (System settings): Under development, Under testing, UAT, Go live or Hypercare. Everyone sees it beside the page titles.',
            'System settings, in sections you open and close: project stage, the authenticator app at sign-in, password expiry, length and complexity, the lock after failed sign-ins, automatic sign-out, the Django admin site, sample data and task data; each with its own switch (administrators). Outgoing email is set on the server (EMAIL_HOST and the other email settings).',
            'Lock after failed sign-ins: how many failures lock (5 by default), for how long (24 hours by default, or until an administrator unlocks it), and whether the whole account or only the address the failures came from is locked. Locked accounts are listed on User access (filter Locked); open one, then Password and sign-in, then Unlock.',
            'To turn on the authenticator app at sign-in (free, no messages): you first set up your own app (scan the QR code, enter its code); then everyone else sets theirs up at their next sign-in. A lost phone: User access › Password and sign-in › Reset app.',
            'Django admin site (System settings; administrators): the technical administration site at /admin/. Off by default, so no extra sign-in page is open to the internet; switch it on only while you need it. The server can fix it on or off (DJANGO_ADMIN_ENABLED), and the switch then shows it as locked.',
            'Sample data (System settings; administrators): "Load sample data" adds the sample register (about 55 tasks of all work groups, with activities, links and decisions) to an empty register, for trials and training. "Remove sample data" deletes only the sample tasks; real tasks stay. A restore point is kept first. No user accounts are created or changed.',
            'Reset task data (System settings, at the end; administrators): starts the register afresh, for example for the official launch after a trial. Every task is deleted with its activities, partner rows and contributions; work groups, lists, members, users, settings and the audit trail stay. A restore point is kept first, and you type RESET TASKS and your password to confirm. Task numbers start again from 001.',
            'Backup & restore, System errors & alerts: for administrators.',
          ],
        },
      ],
    },
    {
      id: 'bell',
      icon: 'bell',
      title: 'Notifications and the status workflow',
      summary: 'The bell tells you what waits for you; each task shows its history.',
      blocks: [
        {
          list: [
            'The bell at the top counts the things waiting for you, grouped as “Sent back to you”, “Waiting for your decision” and “To complete”. New items are marked New.',
            'Click an item: the task opens with a note on what to do, and the button to use is highlighted.',
            'Items leave the list by themselves once the work is done, by you or by someone else.',
            'On each task, the status workflow shows the four stages, who took each step and when, and the full history with every reason.',
          ],
        },
      ],
    },
  ],
  faq: [
    { q: 'I did not receive the sign-in code.', a: 'Check your junk folder, wait 30 seconds and choose “Send a new code”. Use the latest email: an earlier code no longer works. If your account has no email address, ask an administrator to add it.' },
    { q: 'Why can I not edit a task?', a: 'A task can be changed only while it is Draft or Needs completion, by its group’s Focal Point or leader. Once submitted, withdraw it to Draft first (before the leader decides).' },
    { q: 'Why does the leader not see my task?', a: 'The leader sees tasks that are Ready to include. Choose “Submit to the leader” on the task.' },
    { q: 'The leader is on leave and nothing moves.', a: 'The leader can name a delegate on the Leader approvals page; an administrator can do it for them.' },
    { q: 'Where do I see why a task came back?', a: 'In the bell, on the task’s page (at the top and in the status workflow), and in the audit trail.' },
    { q: 'Can I see other groups’ tasks?', a: 'Only those linked to your group, in a short form. The TMO, administrators and viewers see every register.' },
    { q: 'The application only shows a password form.', a: 'Your password expired, or an administrator set a temporary one. Enter the current (or temporary) password and choose a new one: the application opens again at once.' },
    { q: 'I forgot my password or my account is locked.', a: 'Ask an administrator: on the User access page they can unlock your account or give you a temporary password, which you then change.' },
  ],
};

export const GUIDE = en;
