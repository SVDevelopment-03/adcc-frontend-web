/**
 * Full bilingual Privacy Policy content, sourced verbatim from:
 *  - "ADCC Privacy Policy - English.docx"
 *  - "ADCC Privacy Policy - Arabic.docx"
 *
 * Kept as structured data (rather than i18n JSON strings) because this is a
 * long-form legal document, not short UI copy — it renders straight through
 * PrivacyPolicy.tsx based on the active locale.
 */

/** A paragraph (string), a bullet list (string[]), or a bolded sub-heading within a section. */
export type PrivacyBlock = string | string[] | { sub: string };

export interface PrivacySection {
  heading: string;
  blocks: PrivacyBlock[];
}

export interface PrivacyPolicyContent {
  title: string;
  lastUpdated: string;
  intro: PrivacyBlock[];
  sections: PrivacySection[];
}

export const PRIVACY_POLICY_EN: PrivacyPolicyContent = {
  title: "Privacy Policy",
  lastUpdated: "Last Updated: 3 September 2026",
  intro: [
    "Abu Dhabi Cycling Club (“ADCC”, “the Club”, “we”, “our” or “us”) respects the privacy of individuals who visit and interact with its website. This Privacy Policy explains, in clear terms, what information may be collected through the website, why it is used, how it may be shared and protected, and the choices available to you in relation to your personal information.",
    "This Policy applies to the ADCC website and to forms or digital services operated directly by ADCC through the website. Where the website directs you to a third-party platform, mobile application, event-registration service or other external service, the privacy terms of that service may also apply.",
    "ADCC operates within the Emirate of Abu Dhabi and forms part of Abu Dhabi’s sporting ecosystem. Personal information handled through the website is managed in accordance with the laws, regulations, government policies and information-security requirements applicable to ADCC in the United Arab Emirates and the Emirate of Abu Dhabi.",
  ],
  sections: [
    {
      heading: "1. Information We Collect",
      blocks: [
        "You can browse most areas of the website without identifying yourself. Personal information is generally collected only when you choose to provide it, or when limited technical information is generated through your use of the website.",
        { sub: "Information you provide to us" },
        "Depending on how you use the website, we may receive information such as:",
        [
          "your name;",
          "email address;",
          "telephone number;",
          "the contents of an enquiry, message or feedback submitted through the Contact Us form;",
          "correspondence exchanged with ADCC after you contact us;",
          "information you provide when enquiring about membership, cycling activities, events, training, community initiatives, challenges or other Club services; and",
          "any other information you choose to provide through an ADCC-operated form or communication channel.",
        ],
        "Please avoid including sensitive or confidential information in a general enquiry unless it is necessary for us to deal with your request.",
        "Where a particular event, programme or activity requires additional information — for example, information concerning eligibility, age, emergency contacts or participation requirements — the relevant registration process may explain separately what information is required and how it will be used.",
        { sub: "Information collected when you use the website" },
        "Certain technical information may be recorded automatically when you access the website. Depending on the technology in use, this may include:",
        [
          "Internet Protocol (IP) address;",
          "browser type and version;",
          "device and operating-system information;",
          "preferred language;",
          "date and time of access;",
          "pages viewed and links followed;",
          "referring website or source;",
          "files or materials accessed or downloaded;",
          "general location information derived from an IP address, such as country or region; and",
          "technical records necessary for website security, performance and troubleshooting.",
        ],
        "This information is principally used to operate the website, maintain security, understand general patterns of use and improve the digital experience offered to visitors.",
      ],
    },
    {
      heading: "2. How We Use Information",
      blocks: [
        "Information collected through the website may be used to:",
        [
          "respond to questions, requests, feedback or complaints;",
          "provide information about ADCC, its activities, events, training opportunities, community programmes, cycling tracks and challenges;",
          "administer requests or registrations submitted through ADCC-operated channels;",
          "support communication relating to an event, programme or service in which you have expressed an interest;",
          "maintain the functionality, security and integrity of the website;",
          "diagnose technical issues and prevent misuse, fraudulent activity or unauthorised access;",
          "assess how visitors use the website and improve its content, accessibility, navigation and performance;",
          "maintain appropriate administrative and operational records;",
          "fulfil ADCC’s official functions and responsibilities;",
          "coordinate with relevant government entities or service partners where this is necessary to deal with your request or provide a service; and",
          "meet applicable legal, regulatory, governmental, audit, security or records-management requirements.",
        ],
        "We do not use personal information submitted through the website for unrelated commercial purposes, and ADCC does not sell personal information.",
      ],
    },
    {
      heading: "3. Communications",
      blocks: [
        "If you contact ADCC, we may use the contact details you provide to respond to you and to continue correspondence concerning your enquiry.",
        "Where you specifically request updates about an ADCC event, activity, programme or service, we may also use your contact details to provide those updates. Communications of this kind will be limited to the purpose for which the details were provided, unless you have separately agreed to receive other information.",
        "You may ask us to stop optional communications at any time using the contact details set out below or any unsubscribe facility made available with the communication.",
      ],
    },
    {
      heading: "4. Cookies and Similar Technologies",
      blocks: [
        "The website may use cookies or similar technologies where required for its operation, functionality, security or measurement.",
        "Cookies are small data files stored by a browser or device when a website is visited. Depending on the configuration of the website, they may be used to:",
        [
          "maintain essential website functions;",
          "remember preferences such as language selection;",
          "support secure and reliable navigation;",
          "understand general website usage and performance; and",
          "detect and address technical or security issues.",
        ],
        "ADCC does not state through this Policy that advertising or behavioural-profiling cookies are used unless such technologies are specifically introduced on the website.",
        "You can control or delete cookies through your browser settings. Blocking certain cookies may affect the operation of some website features.",
        "Where applicable law or government policy requires a particular form of consent before a non-essential cookie or similar technology is activated, the relevant consent mechanism will be used.",
      ],
    },
    {
      heading: "5. Analytics and Website Performance",
      blocks: [
        "ADCC may use approved technical or analytical tools to obtain statistical information about website traffic and performance.",
        "Where such tools are used, information may include the number of visits to a page, general traffic sources, device or browser information and patterns of interaction with the website. Wherever reasonably practicable, ADCC seeks to use this information in aggregated or non-identifying form.",
        "Information obtained for website measurement is used to understand whether the website is functioning effectively and to identify opportunities to improve the services and information made available to the public.",
      ],
    },
    {
      heading: "6. When Information May Be Shared",
      blocks: [
        "ADCC may disclose information only where there is an appropriate operational, governmental, legal or security reason to do so.",
        "Recipients may include:",
        [
          "Abu Dhabi Sports Council and other relevant Abu Dhabi Government entities;",
          "federal or local government authorities where required or authorised;",
          "technology, hosting, website-maintenance, communications and information-security providers acting on ADCC’s behalf;",
          "partners involved in delivering an event, programme, community activity or other service requested by you, where sharing is necessary for that purpose;",
          "professional advisers, auditors or authorised contractors subject to appropriate confidentiality requirements; and",
          "competent authorities where disclosure is required by law, legal process, regulatory requirement, public-safety considerations or the protection of legal rights.",
        ],
        "Service providers are given access only to information reasonably required for the services they perform and are expected to handle that information in accordance with applicable confidentiality, security and governmental requirements.",
        "ADCC does not sell, rent or trade personal information.",
      ],
    },
    {
      heading: "7. External Websites and Services",
      blocks: [
        "The website may contain links to services that are not operated by ADCC, including app stores, map or navigation services, social-media platforms, event-registration platforms, partner websites and other third-party services.",
        "Once you follow an external link, the collection and use of information by the external service is governed by that service’s own terms and privacy practices. ADCC does not control the privacy or security practices of independent third parties.",
        "We encourage you to review the relevant privacy notice before submitting personal information to an external service.",
      ],
    },
    {
      heading: "8. DARRAJA Mobile Application",
      blocks: [
        "The website may provide links allowing visitors to download or access the DARRAJA mobile application.",
        "This Privacy Policy governs information collected through this website and ADCC-operated web forms. Data processed within a mobile application is subject to the privacy information made available for that application, unless the application expressly states that this Policy also governs its processing activities.",
        "The Apple App Store, Google Play and other distribution platforms may independently collect information when you visit or use their services. Their handling of that information is governed by their respective privacy policies.",
      ],
    },
    {
      heading: "9. Information Concerning Children and Young People",
      blocks: [
        "ADCC promotes cycling among different age groups, including junior and young riders. Some Club programmes or events may therefore be open to individuals under the age of majority.",
        "The general website does not require a child to provide personal information merely to browse publicly available content.",
        "Where a programme, competition, event or other activity requires information relating to a minor, ADCC may require the involvement or authorisation of a parent or legal guardian in accordance with the nature of the activity and applicable requirements.",
        "Parents and guardians should not provide more information about a child than is reasonably required for the relevant service or activity.",
        "If you believe that personal information concerning a minor has been submitted inappropriately through the website, please contact ADCC so that the matter can be reviewed.",
      ],
    },
    {
      heading: "10. Information Security",
      blocks: [
        "ADCC takes reasonable administrative, organisational and technical measures to safeguard information handled through the website against unauthorised access, loss, misuse, alteration, disclosure or destruction.",
        "These measures may include access controls, secure infrastructure, system monitoring, technical safeguards, restricted administrative privileges and appropriate controls over service providers.",
        "No website or electronic transmission can, however, be guaranteed to be completely secure. Users should therefore exercise appropriate care when sending information online and should not submit confidential information through an ordinary web form where a more secure channel has been provided.",
      ],
    },
    {
      heading: "11. Storage and Retention",
      blocks: [
        "Information is retained only for as long as it is reasonably required for the purpose for which it was collected and in accordance with any applicable government records-management, archival, legal, audit or operational requirements.",
        "Retention periods may therefore differ according to the nature of the information.",
        "For example, correspondence concerning a general enquiry may not need to be retained for the same period as a record connected with an official programme, transaction, complaint, event or government activity.",
        "When information is no longer required and there is no obligation to retain it, it may be securely deleted, anonymised or otherwise disposed of in accordance with applicable procedures.",
      ],
    },
    {
      heading: "12. Processing and Storage Outside the UAE",
      blocks: [
        "Some technology or service providers supporting digital services may operate infrastructure in more than one jurisdiction.",
        "Where information is processed, accessed or stored outside the United Arab Emirates, ADCC will address such arrangements in accordance with the government policies, security requirements and other legal or contractual safeguards applicable to the Club and to the information concerned.",
      ],
    },
    {
      heading: "13. Your Information and Your Requests",
      blocks: [
        "Subject to the nature of the record and the requirements applicable to ADCC, you may contact us to:",
        [
          "ask whether we hold personal information concerning you;",
          "request access to information you have provided;",
          "ask for inaccurate or incomplete information to be corrected;",
          "update your contact details;",
          "withdraw a consent that you previously provided, where the relevant processing depends upon that consent;",
          "object to or ask about a particular use of your information; or",
          "request deletion of information where deletion is permitted and the information is not required to be preserved as an official, governmental, legal, security or operational record.",
        ],
        "Certain requests may require reasonable verification of identity before information is disclosed or changed.",
        "A request may also be subject to limitations where information must be retained under applicable government records-management rules, legal requirements, public-interest considerations, security requirements or the rights of another person.",
      ],
    },
    {
      heading: "14. Accuracy of Information",
      blocks: [
        "Where you provide personal information to ADCC, you are encouraged to ensure that it is accurate and current.",
        "If information you have provided changes — particularly contact details required for an ongoing enquiry, registration or service — you may contact ADCC to have it updated where appropriate.",
      ],
    },
    {
      heading: "15. Changes to This Privacy Policy",
      blocks: [
        "ADCC may amend this Privacy Policy from time to time to reflect changes in the website, Club services, technology, government requirements or applicable law.",
        "The latest version will be published on this page together with the date of the most recent revision.",
        "Where a change materially affects how information previously provided by users is handled, ADCC may provide additional notice where appropriate.",
      ],
    },
    {
      heading: "16. Contact Us",
      blocks: [
        "Questions, concerns or requests concerning this Privacy Policy or the handling of information through the website may be directed to:",
        [
          "Abu Dhabi Cycling Club",
          "Abu Dhabi, United Arab Emirates",
          "Email: info@adcyclingclub.ae",
          "Telephone: +971 2 654 5645",
        ],
        "For matters that fall within the remit of another Abu Dhabi Government entity, ADCC may direct the enquiry to the appropriate authority.",
      ],
    },
    {
      heading: "17. Governing Framework and Language",
      blocks: [
        "This Privacy Policy is to be read in accordance with the laws of the United Arab Emirates, the laws and regulations applicable in the Emirate of Abu Dhabi, and the governmental policies and requirements applicable to ADCC.",
        "The Policy may be published in Arabic and English. If any inconsistency arises between the two versions in relation to interpretation or application, the Arabic version shall prevail to the extent permitted by applicable law.",
      ],
    },
    {
      heading: "18. Google Play Policy Information – Addendum",
      blocks: [
        "This addendum reproduces Google Play policy information supplied separately by Google regarding the DARRAJA mobile application. It is appended for reference and does not modify the Privacy Policy set out above.",
        { sub: "Policy Deadlines" },
        "Google regularly updates its Developer Program Policies to help ensure a safe and trusted experience for users on Google Play. Set out below are the latest changes to those policies that are relevant to the DARRAJA app, including when each change takes effect and resources to help prepare for it. All dates are shown in year-month-day (YYYY-MM-DD) format. For policy deadlines older than three months, see Google's Policy Archive (support.google.com/googleplay/android-developer/answer/13386702).",
        { sub: "2026-08-26 — Google Play Families Policies" },
        "Google is expanding its Families Policy Requirements policy to prohibit developers of anonymous chat apps from targeting children. Announced 2026-07-15. Reference: support.google.com/googleplay/android-developer/answer/9893335.",
        { sub: "2026-08-26 — Child Endangerment" },
        "Google is expanding its Child Safety Standards policy to apply to anonymous chat and random chat apps. Announced 2026-07-15. Reference: support.google.com/googleplay/android-developer/answer/9878809.",
        { sub: "2026-08-26 — Age-Restricted Content and Functionality" },
        "Google is expanding its Age-Restricted Content and Functionality policy to apply to anonymous chat and random chat apps. Announced 2026-07-15. Reference: support.google.com/googleplay/android-developer/answer/16302250.",
        { sub: "2026-09-30 — Play Console Requirements" },
        "To meet Android developer verification and Play Console requirements, developers must register their Play apps in Play Console. Google states that most apps have been registered automatically, but developers should confirm registration of any remaining apps to avoid removal from Google Play and to ensure a seamless installation experience for users; Play Console can also be used to register apps distributed outside of Google Play. Announced 2026-07-15. Reference: support.google.com/googleplay/android-developer/answer/10788890.",
        { sub: "2027-01-27 — Contacts Permissions" },
        "Google is introducing a Contacts Permissions policy governing broad access to users' contacts. Apps that do not need broad access must use the Android Contact Picker, a more secure alternative that minimizes data collection. Announced 2026-04-15. Reference: support.google.com/googleplay/android-developer/answer/13986130.",
        { sub: "2027-01-27 — Location Permissions" },
        "Google is updating its Location Permissions policy to introduce a location button as the recommended minimum-scope alternative for requesting precise location. Announced 2026-04-15. Reference: support.google.com/googleplay/android-developer/answer/13986130.",
        { sub: "2027-01-27 — Use of SMS or Call Log Permission Groups" },
        "Google's SMS and Call Log Permissions policy will no longer permit account verification via phone call as a use case for the READ_CALL_LOG permission. Account verification should instead use the Digital Credentials API or the SMS Retriever API. Announced 2026-07-15. Reference: support.google.com/googleplay/android-developer/answer/17225965.",
        { sub: "2027-01-27 — Foreground Service and Full-Screen Intent Requirements" },
        "Google is removing geofencing as an approved foreground-services use case; the Geofence API should be used for this purpose instead. Announced 2026-04-15. Reference: support.google.com/googleplay/android-developer/answer/16965181.",
        "This addendum is provided in English only, as it reproduces policy information published by Google. It does not affect the Arabic version of the Privacy Policy, which continues to prevail as described in Section 17 above.",
      ],
    },
  ],
};

export const PRIVACY_POLICY_AR: PrivacyPolicyContent = {
  title: "سياسة الخصوصية",
  lastUpdated: "آخر تحديث: 3 سبتمبر 2026",
  intro: [
    "يحترم نادي أبوظبي للدراجات (المشار إليه فيما يلي اختصاراً بـ «ADCC» أو بـ «النادي» أو بضمائر المتكلّم الدالة عليه) خصوصية الأفراد الذين يزورون موقعه الإلكتروني ويتفاعلون معه. وتوضّح سياسة الخصوصية هذه، بعبارات واضحة، المعلومات التي قد تُجمع عبر الموقع، وأغراض استخدامها، وكيفية مشاركتها وحمايتها، والخيارات المتاحة لكم فيما يتعلّق بمعلوماتكم الشخصية.",
    "تسري هذه السياسة على الموقع الإلكتروني لنادي أبوظبي للدراجات، وعلى النماذج أو الخدمات الرقمية التي يديرها النادي مباشرةً عبر الموقع. وإذا أحالكم الموقع إلى منصة تابعة لطرف ثالث، أو تطبيق للهواتف المتحركة، أو خدمة للتسجيل في الفعاليات، أو أي خدمة خارجية أخرى، فقد تسري أيضاً أحكام الخصوصية الخاصة بتلك الخدمة.",
    "يمارس نادي أبوظبي للدراجات أعماله في إمارة أبوظبي، ويشكّل جزءاً من منظومتها الرياضية. وتُدار المعلومات الشخصية التي يجري التعامل معها عبر الموقع وفقاً للقوانين واللوائح والسياسات الحكومية ومتطلبات أمن المعلومات السارية على النادي في دولة الإمارات العربية المتحدة وإمارة أبوظبي.",
  ],
  sections: [
    {
      heading: "1. المعلومات التي نجمعها",
      blocks: [
        "يمكنكم تصفّح معظم أقسام الموقع دون الإفصاح عن هويتكم. وبوجه عام، لا تُجمع المعلومات الشخصية إلا عندما تختارون تقديمها، أو عندما ينتج عن استخدامكم للموقع قدر محدود من المعلومات التقنية.",
        { sub: "المعلومات التي تقدّمونها إلينا" },
        "قد نتلقّى، بحسب كيفية استخدامكم للموقع، معلومات من قبيل:",
        [
          "اسمكم؛",
          "عنوان بريدكم الإلكتروني؛",
          "رقم هاتفكم؛",
          "مضمون أي استفسار أو رسالة أو ملاحظات مقدّمة عبر نموذج «تواصل معنا»؛",
          "المراسلات المتبادلة مع النادي بعد تواصلكم معنا؛",
          "المعلومات التي تقدّمونها عند الاستفسار عن العضوية أو أنشطة ركوب الدراجات أو الفعاليات أو التدريب أو المبادرات المجتمعية أو التحديات أو غيرها من خدمات النادي؛",
          "وأي معلومات أخرى تختارون تقديمها عبر نموذج أو قناة تواصل يديرها النادي.",
        ],
        "يُرجى تجنّب إدراج معلومات حسّاسة أو سرية في الاستفسارات العامة، ما لم يكن ذلك ضرورياً لمعالجة طلبكم.",
        "إذا تطلّبت فعالية أو برنامج أو نشاط معيّن معلومات إضافية، مثل المعلومات المتعلقة بأهلية المشاركة أو العمر أو جهات الاتصال في حالات الطوارئ أو متطلبات المشاركة، فقد توضّح إجراءات التسجيل المعنية، بصورة منفصلة، المعلومات المطلوبة وكيفية استخدامها.",
        { sub: "المعلومات التي تُجمع عند استخدام الموقع" },
        "قد تُسجّل بعض المعلومات التقنية تلقائياً عند دخولكم إلى الموقع. وبحسب التقنية المستخدمة، قد تشمل هذه المعلومات ما يلي:",
        [
          "عنوان بروتوكول الإنترنت (IP)؛",
          "نوع المتصفّح وإصداره؛",
          "معلومات الجهاز ونظام التشغيل؛",
          "اللغة المفضّلة؛",
          "تاريخ الدخول إلى الموقع ووقته؛",
          "الصفحات التي تصفّحتموها والروابط التي انتقلتم إليها؛",
          "الموقع الإلكتروني أو المصدر الذي أحالكم إلى الموقع؛",
          "الملفات أو المواد التي اطّلعتم عليها أو نزّلتموها؛",
          "معلومات الموقع الجغرافي العامة المستدلّ عليها من عنوان بروتوكول الإنترنت، مثل الدولة أو المنطقة؛",
          "والسجلات التقنية اللازمة لأمن الموقع وأدائه وتشخيص المشكلات الفنية ومعالجتها.",
        ],
        "تُستخدم هذه المعلومات بصورة رئيسية لتشغيل الموقع والحفاظ على أمنه وفهم الأنماط العامة لاستخدامه وتحسين التجربة الرقمية المقدّمة لزوّاره.",
      ],
    },
    {
      heading: "2. كيفية استخدام المعلومات",
      blocks: [
        "قد تُستخدم المعلومات التي تُجمع عبر الموقع للأغراض التالية:",
        [
          "الردّ على الأسئلة والطلبات والملاحظات والشكاوى؛",
          "تقديم معلومات عن النادي وأنشطته وفعالياته وفرص التدريب والبرامج المجتمعية ومسارات ركوب الدراجات والتحديات؛",
          "إدارة الطلبات أو عمليات التسجيل المقدّمة عبر القنوات التي يديرها النادي؛",
          "دعم التواصل المتعلّق بفعالية أو برنامج أو خدمة أبديتم اهتماماً بها؛",
          "الحفاظ على وظائف الموقع وأمنه وسلامته؛",
          "تشخيص المشكلات التقنية ومنع إساءة الاستخدام أو الأنشطة الاحتيالية أو الوصول غير المصرّح به؛",
          "تقييم كيفية استخدام الزوّار للموقع وتحسين محتواه وإمكانية الوصول إليه وسهولة التنقّل فيه وأدائه؛",
          "الاحتفاظ بالسجلات الإدارية والتشغيلية المناسبة؛",
          "الاضطلاع بالمهام والمسؤوليات الرسمية للنادي؛",
          "التنسيق مع الجهات الحكومية المعنية أو شركاء تقديم الخدمات، متى كان ذلك ضرورياً لمعالجة طلبكم أو تقديم خدمة؛",
          "والوفاء بالمتطلبات القانونية أو التنظيمية أو الحكومية أو متطلبات التدقيق أو الأمن أو إدارة السجلات المعمول بها.",
        ],
        "لا نستخدم المعلومات الشخصية المقدّمة عبر الموقع لأغراض تجارية غير ذات صلة، ولا يبيع النادي المعلومات الشخصية.",
      ],
    },
    {
      heading: "3. الاتصالات والمراسلات",
      blocks: [
        "إذا تواصلتم مع النادي، فقد نستخدم بيانات الاتصال التي تقدّمونها للردّ عليكم ومواصلة المراسلات المتعلقة باستفساركم.",
        "إذا طلبتم صراحةً تلقّي مستجدات بشأن فعالية أو نشاط أو برنامج أو خدمة تابعة للنادي، فقد نستخدم أيضاً بيانات اتصالكم لإرسال تلك المستجدات. وتقتصر هذه المراسلات على الغرض الذي قُدّمت البيانات من أجله، ما لم توافقوا بصورة منفصلة على تلقّي معلومات أخرى.",
        "يمكنكم أن تطلبوا منا إيقاف المراسلات الاختيارية في أي وقت، باستخدام بيانات الاتصال المبيّنة أدناه أو أي وسيلة لإلغاء الاشتراك متاحة ضمن المراسلات.",
      ],
    },
    {
      heading: "4. ملفات تعريف الارتباط والتقنيات المماثلة",
      blocks: [
        "قد يستخدم الموقع ملفات تعريف الارتباط أو التقنيات المماثلة عند الحاجة إليها لتشغيله أو أداء وظائفه أو ضمان أمنه أو قياس مؤشرات استخدامه وأدائه.",
        "ملفات تعريف الارتباط هي ملفات بيانات صغيرة يخزّنها المتصفّح أو الجهاز عند زيارة موقع إلكتروني. وقد تُستخدم، بحسب إعدادات الموقع، للأغراض التالية:",
        [
          "الحفاظ على الوظائف الأساسية للموقع؛",
          "تذكّر التفضيلات، مثل اللغة المختارة؛",
          "دعم التنقّل الآمن والموثوق في الموقع؛",
          "فهم الأنماط العامة لاستخدام الموقع وأدائه؛",
          "ورصد المشكلات التقنية أو الأمنية ومعالجتها.",
        ],
        "لا يقرّ النادي، بموجب هذه السياسة، باستخدام ملفات تعريف الارتباط لأغراض الإعلان أو إنشاء الملفات التعريفية السلوكية، ما لم تُدرج هذه التقنيات تحديداً في الموقع.",
        "يمكنكم التحكّم في ملفات تعريف الارتباط أو حذفها من خلال إعدادات المتصفّح. وقد يؤثر حظر بعض هذه الملفات في تشغيل بعض خصائص الموقع.",
        "إذا اشترط القانون أو السياسة الحكومية المعمول بهما شكلاً معيّناً من الموافقة قبل تفعيل ملف تعريف ارتباط غير أساسي أو تقنية مماثلة، فستُستخدم الآلية المناسبة للحصول على تلك الموافقة.",
      ],
    },
    {
      heading: "5. التحليلات وأداء الموقع",
      blocks: [
        "قد يستخدم النادي أدوات تقنية أو تحليلية معتمدة للحصول على معلومات إحصائية عن حركة الزيارات إلى الموقع وأدائه.",
        "عند استخدام هذه الأدوات، قد تشمل المعلومات عدد زيارات الصفحة، والمصادر العامة لحركة الزيارات، ومعلومات الجهاز أو المتصفّح، وأنماط التفاعل مع الموقع. ويسعى النادي، كلّما كان ذلك ممكناً بصورة معقولة، إلى استخدام هذه المعلومات في صورة مجمّعة أو غير كاشفة للهوية.",
        "تُستخدم المعلومات التي تُجمع لقياس أداء الموقع لتقييم مدى فاعلية عمله وتحديد فرص تحسين الخدمات والمعلومات المتاحة للجمهور.",
      ],
    },
    {
      heading: "6. الحالات التي يجوز فيها مشاركة المعلومات",
      blocks: [
        "لا يجوز للنادي الإفصاح عن المعلومات إلا عند وجود مسوّغ تشغيلي أو حكومي أو قانوني أو أمني مناسب لذلك.",
        "قد تشمل الجهات المتلقّية للمعلومات ما يلي:",
        [
          "مجلس أبوظبي الرياضي وغيره من الجهات المعنية التابعة لحكومة أبوظبي؛",
          "السلطات الحكومية الاتحادية أو المحلية، متى كان الإفصاح مطلوباً أو مأذوناً به؛",
          "مزوّدو خدمات التقنية والاستضافة وصيانة المواقع والاتصالات وأمن المعلومات الذين يعملون نيابةً عن النادي؛",
          "الشركاء المشاركون في تقديم فعالية أو برنامج أو نشاط مجتمعي أو خدمة أخرى طلبتموها، متى كانت المشاركة ضرورية لهذا الغرض؛",
          "المستشارون المهنيون أو المدقّقون أو المتعاقدون المخوّلون، الخاضعون لمتطلبات السرية المناسبة؛",
          "والسلطات المختصة عندما يكون الإفصاح مطلوباً بموجب القانون أو إجراء قانوني أو متطلب تنظيمي أو اعتبارات السلامة العامة أو حماية الحقوق القانونية.",
        ],
        "لا يُمنح مزوّدو الخدمات حق الوصول إلا إلى المعلومات اللازمة بصورة معقولة لأداء خدماتهم، ويُتوقّع منهم التعامل معها وفقاً لمتطلبات السرية والأمن والمتطلبات الحكومية المعمول بها.",
        "لا يبيع النادي المعلومات الشخصية أو يؤجّرها أو يتاجر بها.",
      ],
    },
    {
      heading: "7. المواقع والخدمات الخارجية",
      blocks: [
        "قد يتضمّن الموقع روابط إلى خدمات لا يديرها النادي، ومنها متاجر التطبيقات وخدمات الخرائط أو الملاحة ومنصات التواصل الاجتماعي ومنصات التسجيل في الفعاليات ومواقع الشركاء وغيرها من خدمات الأطراف الثالثة.",
        "بمجرد انتقالكم عبر رابط خارجي، تخضع عملية جمع المعلومات واستخدامها من جانب الخدمة الخارجية لشروط تلك الخدمة وممارسات الخصوصية الخاصة بها. ولا يتحكّم النادي في ممارسات الخصوصية أو الأمن لدى الأطراف الثالثة المستقلة.",
        "نشجّعكم على مراجعة إشعار الخصوصية المعني قبل تقديم أي معلومات شخصية إلى خدمة خارجية.",
      ],
    },
    {
      heading: "8. تطبيق درّاجة للهواتف المتحركة",
      blocks: [
        "قد يوفّر الموقع روابط تتيح للزوّار تنزيل تطبيق درّاجة للهواتف المتحركة أو الوصول إليه.",
        "تحكم سياسة الخصوصية هذه المعلومات التي تُجمع عبر هذا الموقع والنماذج الإلكترونية التي يديرها النادي. وتخضع البيانات التي تُعالج داخل تطبيق للهواتف المتحركة لمعلومات الخصوصية المتاحة بشأن ذلك التطبيق، ما لم ينصّ التطبيق صراحةً على خضوع أنشطة معالجة البيانات فيه لهذه السياسة أيضاً.",
        "قد يجمع متجر تطبيقات أبل (آب ستور) وجوجل بلاي وغيرهما من منصات توزيع التطبيقات معلومات بصورة مستقلة عند زيارتكم لخدماتها أو استخدامها. ويخضع تعامل كل منها مع تلك المعلومات لسياسة الخصوصية الخاصة به.",
      ],
    },
    {
      heading: "9. المعلومات المتعلقة بالأطفال واليافعين",
      blocks: [
        "يشجّع النادي ركوب الدراجات بين مختلف الفئات العمرية، بما في ذلك الدرّاجون الناشئون والشباب. ولذلك، قد تكون بعض برامج النادي أو فعالياته متاحة للأفراد الذين لم يبلغوا سن الرشد.",
        "لا يشترط الموقع العام على الطفل تقديم معلومات شخصية لمجرد تصفّح المحتوى المتاح للجمهور.",
        "إذا تطلّب برنامج أو مسابقة أو فعالية أو نشاط آخر معلومات تتعلّق بقاصر، فقد يشترط النادي مشاركة أحد الوالدين أو الولي القانوني أو الحصول على موافقته، وفقاً لطبيعة النشاط والمتطلبات المعمول بها.",
        "ينبغي للوالدين والأولياء القانونيين ألّا يقدّموا معلومات عن الطفل تتجاوز القدر اللازم بصورة معقولة للخدمة أو النشاط المعني.",
        "إذا كنتم تعتقدون أن معلومات شخصية تتعلّق بقاصر قد قُدّمت بصورة غير ملائمة عبر الموقع، يُرجى التواصل مع النادي ليتسنّى له مراجعة الأمر.",
      ],
    },
    {
      heading: "10. أمن المعلومات",
      blocks: [
        "يتخذ النادي تدابير إدارية وتنظيمية وتقنية معقولة لحماية المعلومات التي يجري التعامل معها عبر الموقع من الوصول غير المصرّح به أو الفقدان أو إساءة الاستخدام أو التعديل أو الإفصاح أو الإتلاف.",
        "قد تشمل هذه التدابير ضوابط الوصول والبنية التحتية الآمنة ومراقبة الأنظمة وتدابير الحماية التقنية وتقييد الصلاحيات الإدارية وفرض الضوابط المناسبة على مزوّدي الخدمات.",
        "ومع ذلك، لا يمكن ضمان الأمن التام لأي موقع إلكتروني أو عملية إرسال إلكتروني للمعلومات. ولذلك، ينبغي للمستخدمين توخّي الحيطة اللازمة عند إرسال المعلومات عبر الإنترنت، وعدم تقديم معلومات سرية عبر نموذج إلكتروني عادي عند توفير قناة أكثر أماناً.",
      ],
    },
    {
      heading: "11. تخزين المعلومات والاحتفاظ بها",
      blocks: [
        "لا يُحتفظ بالمعلومات إلا للمدة اللازمة بصورة معقولة لتحقيق الغرض الذي جُمعت من أجله، ووفقاً لأي متطلبات حكومية سارية لإدارة السجلات والأرشفة، أو متطلبات قانونية أو متطلبات تدقيق أو تشغيل معمول بها.",
        "وعليه، قد تختلف مدد الاحتفاظ بالمعلومات بحسب طبيعتها.",
        "فعلى سبيل المثال، قد لا يستدعي الاحتفاظ بالمراسلات المتعلقة باستفسار عام المدة نفسها اللازمة للاحتفاظ بسجل يرتبط ببرنامج رسمي أو معاملة أو شكوى أو فعالية أو نشاط حكومي.",
        "عندما تنتفي الحاجة إلى المعلومات ولا يكون ثمة التزام بالاحتفاظ بها، يجوز حذفها بطريقة آمنة أو إخفاء هوية أصحابها أو التخلّص منها بأي طريقة أخرى وفقاً للإجراءات المعمول بها.",
      ],
    },
    {
      heading: "12. معالجة المعلومات وتخزينها خارج دولة الإمارات",
      blocks: [
        "قد يشغّل بعض مزوّدي التقنية أو الخدمات الداعمين للخدمات الرقمية بنية تحتية في أكثر من نطاق قضائي.",
        "عندما تُعالج المعلومات أو يجري الوصول إليها أو تخزينها خارج دولة الإمارات العربية المتحدة، يتعامل النادي مع هذه الترتيبات وفقاً للسياسات الحكومية ومتطلبات الأمن وغيرها من ضمانات الحماية القانونية أو التعاقدية السارية على النادي والمعلومات المعنية.",
      ],
    },
    {
      heading: "13. معلوماتكم وطلباتكم",
      blocks: [
        "مع مراعاة طبيعة السجل والمتطلبات السارية على النادي، يمكنكم التواصل معنا من أجل:",
        [
          "الاستفسار عمّا إذا كنا نحتفظ بمعلومات شخصية تتعلّق بكم؛",
          "طلب الوصول إلى المعلومات التي قدّمتموها؛",
          "طلب تصحيح المعلومات غير الدقيقة أو غير المكتملة؛",
          "تحديث بيانات اتصالكم؛",
          "سحب موافقة سبق أن قدّمتموها، إذا كانت معالجة المعلومات المعنية تستند إلى تلك الموافقة؛",
          "الاعتراض على استخدام معيّن لمعلوماتكم أو الاستفسار عنه؛",
          "أو طلب حذف المعلومات متى كان الحذف مسموحاً به، ولم يكن الاحتفاظ بها مطلوباً بوصفها سجلاً رسمياً أو حكومياً أو قانونياً أو أمنياً أو تشغيلياً.",
        ],
        "قد تتطلّب بعض الطلبات التحقّق من الهوية بدرجة معقولة قبل الإفصاح عن المعلومات أو تعديلها.",
        "قد يخضع الطلب أيضاً لقيود إذا كان الاحتفاظ بالمعلومات واجباً بموجب قواعد إدارة السجلات الحكومية المعمول بها أو المتطلبات القانونية أو اعتبارات المصلحة العامة أو المتطلبات الأمنية أو حقوق شخص آخر.",
      ],
    },
    {
      heading: "14. دقة المعلومات",
      blocks: [
        "عند تقديم معلومات شخصية إلى النادي، نشجّعكم على التأكّد من دقتها وتحديثها.",
        "إذا طرأ تغيير على المعلومات التي قدّمتموها، ولا سيما بيانات الاتصال اللازمة لاستفسار أو تسجيل أو خدمة قيد الإجراء، فيمكنكم التواصل مع النادي لتحديثها عند الاقتضاء.",
      ],
    },
    {
      heading: "15. التعديلات على سياسة الخصوصية",
      blocks: [
        "يجوز للنادي تعديل سياسة الخصوصية هذه من حين لآخر بما يعكس التغييرات التي تطرأ على الموقع أو خدمات النادي أو التقنية أو المتطلبات الحكومية أو القانون المعمول به.",
        "ستُنشر أحدث نسخة على هذه الصفحة، مرفقةً بتاريخ آخر تعديل.",
        "إذا كان للتعديل أثر جوهري في كيفية التعامل مع المعلومات التي سبق للمستخدمين تقديمها، فقد يقدّم النادي إشعاراً إضافياً عند الاقتضاء.",
      ],
    },
    {
      heading: "16. تواصل معنا",
      blocks: [
        "يمكن توجيه الأسئلة أو المخاوف أو الطلبات المتعلّقة بسياسة الخصوصية هذه أو بكيفية التعامل مع المعلومات عبر الموقع إلى:",
        [
          "نادي أبوظبي للدراجات",
          "أبوظبي، الإمارات العربية المتحدة",
          "البريد الإلكتروني: info@adcyclingclub.ae",
          "الهاتف: ‎+971 2 654 5645",
        ],
        "في المسائل التي تندرج ضمن اختصاص جهة حكومية أخرى في أبوظبي، يجوز للنادي إحالة الاستفسار إلى الجهة المختصة.",
      ],
    },
    {
      heading: "17. الإطار الحاكم واللغة",
      blocks: [
        "تُقرأ سياسة الخصوصية هذه وفقاً لقوانين دولة الإمارات العربية المتحدة والقوانين واللوائح المعمول بها في إمارة أبوظبي، والسياسات والمتطلبات الحكومية السارية على النادي.",
        "يجوز نشر هذه السياسة باللغتين العربية والإنجليزية. وفي حال وجود أي تعارض بين النسختين فيما يتعلّق بالتفسير أو التطبيق، يُعتدّ بالنسخة العربية في حدود ما يسمح به القانون المعمول به.",
      ],
    },
    {
      heading: "18. ملحق المعلومات المتعلقة بسياسات جوجل بلاي",
      blocks: [
        "ينقل هذا الملحق المعلومات المتعلقة بسياسات جوجل بلاي التي قدّمتها جوجل بصورة منفصلة بشأن تطبيق درّاجة للهواتف المتحركة. وقد أُرفق لأغراض الرجوع إليه، ولا يعدّل سياسة الخصوصية المبيّنة أعلاه.",
        { sub: "المواعيد النهائية للامتثال للسياسات" },
        "تحدّث جوجل سياسات برنامج المطوّرين بانتظام للمساعدة في ضمان تجربة آمنة وموثوقة لمستخدمي جوجل بلاي. وفيما يلي أحدث التغييرات التي طرأت على تلك السياسات ذات الصلة بتطبيق درّاجة، بما في ذلك تاريخ سريان كل تغيير والموارد التي تساعد على الاستعداد له. وتُعرض جميع التواريخ بتنسيق السنة-الشهر-اليوم (YYYY-MM-DD). وللاطّلاع على المواعيد النهائية للسياسات التي مضى عليها أكثر من ثلاثة أشهر، يُرجى الرجوع إلى أرشيف سياسات جوجل (support.google.com/googleplay/android-developer/answer/13386702).",
        { sub: "2026-08-26 — سياسات العائلات في جوجل بلاي" },
        "توسّع جوجل نطاق سياستها المتعلقة بمتطلبات سياسة العائلات لحظر استهداف الأطفال من جانب مطوّري تطبيقات الدردشة مجهولة الهوية. تاريخ الإعلان: 2026-07-15. المرجع: support.google.com/googleplay/android-developer/answer/9893335.",
        { sub: "2026-08-26 — تعريض الأطفال للخطر" },
        "توسّع جوجل نطاق سياستها المتعلقة بمعايير سلامة الأطفال لتشمل تطبيقات الدردشة مجهولة الهوية وتطبيقات الدردشة العشوائية. تاريخ الإعلان: 2026-07-15. المرجع: support.google.com/googleplay/android-developer/answer/9878809.",
        { sub: "2026-08-26 — المحتوى والوظائف الخاضعة لقيود عمرية" },
        "توسّع جوجل نطاق سياستها المتعلقة بالمحتوى والوظائف الخاضعة لقيود عمرية لتشمل تطبيقات الدردشة مجهولة الهوية وتطبيقات الدردشة العشوائية. تاريخ الإعلان: 2026-07-15. المرجع: support.google.com/googleplay/android-developer/answer/16302250.",
        { sub: "2026-09-30 — متطلبات Google Play Console" },
        "للوفاء بمتطلبات التحقّق من هوية مطوّري أندرويد ومتطلبات Google Play Console، يتعيّن على المطوّرين تسجيل تطبيقاتهم على جوجل بلاي في Google Play Console. وتفيد جوجل بأن معظم التطبيقات سُجّلت تلقائياً، غير أنه ينبغي للمطوّرين التأكّد من تسجيل أي تطبيقات متبقية لتفادي إزالتها من جوجل بلاي، وضمان تجربة تثبيت سلسة للمستخدمين. ويمكن أيضاً استخدام Google Play Console لتسجيل التطبيقات الموزّعة خارج جوجل بلاي. تاريخ الإعلان: 2026-07-15. المرجع: support.google.com/googleplay/android-developer/answer/10788890.",
        { sub: "2027-01-27 — أذونات الوصول إلى جهات الاتصال" },
        "تستحدث جوجل سياسة لأذونات جهات الاتصال تنظّم الوصول الواسع النطاق إلى جهات اتصال المستخدمين. ويتعيّن على التطبيقات التي لا تحتاج إلى هذا المستوى من الوصول استخدام أداة اختيار جهات الاتصال في أندرويد (Android Contact Picker)، وهي بديل أكثر أماناً يقلّل من جمع البيانات. تاريخ الإعلان: 2026-04-15. المرجع: support.google.com/googleplay/android-developer/answer/13986130.",
        { sub: "2027-01-27 — أذونات الوصول إلى الموقع الجغرافي" },
        "تحدّث جوجل سياستها المتعلقة بأذونات الوصول إلى الموقع الجغرافي لاستحداث زر للموقع الجغرافي، بوصفه البديل الموصى به ذي النطاق الأدنى عند طلب الموقع الجغرافي الدقيق. تاريخ الإعلان: 2026-04-15. المرجع: support.google.com/googleplay/android-developer/answer/13986130.",
        { sub: "2027-01-27 — استخدام مجموعات أذونات الرسائل النصية القصيرة أو سجل المكالمات" },
        "لن تسمح سياسة جوجل المتعلقة بأذونات الرسائل النصية القصيرة وسجل المكالمات بعد الآن بالتحقّق من الحساب عبر مكالمة هاتفية بوصفه حالة استخدام لإذن READ_CALL_LOG. وينبغي بدلاً من ذلك استخدام واجهة برمجة تطبيقات بيانات الاعتماد الرقمية (Digital Credentials API) أو واجهة برمجة تطبيقات استرجاع الرسائل النصية القصيرة (SMS Retriever API) للتحقّق من الحساب. تاريخ الإعلان: 2026-07-15. المرجع: support.google.com/googleplay/android-developer/answer/17225965.",
        { sub: "2027-01-27 — متطلبات الخدمات التي تعمل في المقدّمة وطلبات العرض بملء الشاشة" },
        "تلغي جوجل التسييج الجغرافي من حالات الاستخدام المعتمدة للخدمات التي تعمل في المقدّمة؛ وينبغي بدلاً من ذلك استخدام واجهة برمجة تطبيقات التسييج الجغرافي (Geofence API) لهذا الغرض. تاريخ الإعلان: 2026-04-15. المرجع: support.google.com/googleplay/android-developer/answer/16965181.",
        "يُقدّم هذا الملحق باللغة الإنجليزية فقط، نظراً إلى أنه ينقل معلومات السياسات التي نشرتها جوجل. ولا يؤثر في النسخة العربية من سياسة الخصوصية، التي يظلّ الاعتداد بها قائماً على النحو المبيّن في القسم 17 أعلاه.",
      ],
    },
  ],
};
