import type {
  AgeGroup,
  AppInterest,
  AreaFloodFrequency,
  FloodDepth,
  FloodDuration,
  FloodTimePeriod,
  RoadFloodedExperience,
  RoadFloodFrequency,
} from '@plov-chrok/shared';

export type Locale = 'en' | 'km';

export interface Translations {
  brandSubtitle: string;
  adminLink: string;
  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  privacyLine: string;
  areaLoadError: string;
  districtLoadError: string;
  communeLoadError: string;
  submitGenericError: string;
  optionalTag: string;
  answeredHeading: string;
  editButton: string;
  skippedLabel: string;
  pathwayBadgeYes: string;
  pathwayBadgeObserved: string;
  qAge: {
    category: string;
    title: string;
    subtitle: string;
    options: Record<AgeGroup, string>;
  };
  roadFloodFrequency: {
    label: string;
    options: Record<RoadFloodFrequency, string>;
  };
  q1: {
    category: string;
    title: string;
    subtitle: string;
    provinceLabel: string;
    provinceLoading: string;
    provincePlaceholder: string;
    districtLabel: string;
    districtPlaceholder: string;
    communeLabel: string;
    communePlaceholder: string;
  };
  q2: {
    category: string;
    title: string;
    options: Record<AreaFloodFrequency, string>;
  };
  q3: {
    category: string;
    title: string;
    options: Record<RoadFloodedExperience, string>;
    skippedNoticePrefix: string;
    skippedNoticeSuffix: string;
  };
  q4: {
    category: string;
    title: string;
    subtitle: string;
    importantPrefix: string;
    importantBody: string;
    importantBold: string;
    importantAfter: string;
    mapInstruction: string;
    mapConfirm: string;
    roadNameLabel: string;
    roadNamePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    observedTitle: string;
    observedSubtitle: string;
    observedProvideOption: string;
    observedSkipOption: string;
    observedMapInstruction: string;
    observedMapConfirm: string;
  };
  q5: {
    category: string;
    title: string;
    subtitle: string;
    multiSelectTag: string;
    yearLabel: string;
    yearHint: string;
    selectedCountLabel: (count: number) => string;
    clearAll: string;
    months: string[];
    notSure: string;
  };
  q6: {
    category: string;
    title: string;
    subtitle: string;
    options: Record<FloodTimePeriod, string>;
  };
  q7: {
    category: string;
    title: string;
    subtitle: string;
    options: Record<FloodDepth, string>;
  };
  q8: {
    category: string;
    title: string;
    options: Record<FloodDuration, string>;
  };
  q9: {
    category: string;
    title: string;
    subtitle: string;
    provideOption: string;
    skipOption: string;
    mapInstruction: string;
    mapConfirm: string;
    roadNameLabel: string;
    roadNamePlaceholder: string;
  };
  qApp: {
    category: string;
    title: string;
    subtitle: string;
    options: Record<AppInterest, string>;
    commentLabel: string;
    commentPlaceholder: string;
  };
  map: {
    loading: string;
    searchPlaceholder: string;
    findArea: string;
    searching: string;
    noSearchResults: string;
    searchUnavailable: string;
    boundsClickWarning: string;
    boundsDragWarning: string;
    hintOverlay: string;
    confirmedLabel: string;
    pendingLabel: string;
    latShort: string;
    lngShort: string;
    clearButton: string;
    emptyHint: string;
  };
  validation: {
    qAge: string;
    q1: string;
    q2: string;
    q3: string;
    q4Pin: string;
    q4Confirm: string;
    q4RoadFrequency: string;
    q5Type: string;
    q5Date: string;
    q5Future: string;
    q6: string;
    q7: string;
    q8: string;
    q4ObservedChoice: string;
    q9Choice: string;
    q9Confirm: string;
    q9RoadFrequency: string;
    qApp: string;
    generic: string;
  };
  footer: {
    progressOf: (done: number, total: number) => string;
    incompleteHint: string;
    submitButton: string;
    submittingButton: string;
  };
  success: {
    title: string;
    body: string;
    referenceLabel: string;
    submitAnother: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    brandSubtitle: 'Cambodia Community Road Flood Platform',
    adminLink: 'Admin',
    heroBadge: '10 Short Questions • Saved Directly to Flood Database',
    heroTitle: 'Help map flooded roads and keep communities moving safely',
    heroDescription:
      'Answer the questions below in order and tap the map to mark any flooded road or dry alternative street.',
    privacyLine:
      '100% anonymous — no account, name, phone number, home address, or device GPS collected.',
    areaLoadError:
      'Could not load Cambodian areas from the database. Please refresh and try again.',
    districtLoadError: 'Failed to load districts for this province.',
    communeLoadError: 'Failed to load communes for this district.',
    submitGenericError:
      'Could not submit your report right now. Please try again.',
    optionalTag: '(Optional)',
    answeredHeading: 'Answered questions',
    editButton: 'Edit',
    skippedLabel: 'Skipped',
    pathwayBadgeYes: 'Commute road flooded — full flood details',
    pathwayBadgeObserved: 'Alternate path — report a road you once saw flooded',
    qAge: {
      category: 'Demographics',
      title: 'What is your age group?',
      subtitle: 'Helps us understand who travels along flooded routes.',
      options: {
        'Under 18': 'Under 18',
        '18–25': '18–25',
        '26–35': '26–35',
        '36–50': '36–50',
        '51+': '51+',
        'Prefer not to say': 'Prefer not to say',
      },
    },
    roadFloodFrequency: {
      label: 'How often does this road flood? *',
      options: {
        'Several times a year': 'Several times a year',
        'Every rainy season': 'Every rainy season',
        'Every year': 'Every year',
        'Every few years': 'Every few years',
        'Only once': 'Only once',
        'Not sure': 'Not sure',
      },
    },
    q1: {
      category: 'General Area',
      title: 'Which area do you live in?',
      subtitle:
        'Choose only your general residential area. Never enter your house number or street address.',
      provinceLabel: 'Province / Capital',
      provinceLoading: 'Loading areas...',
      provincePlaceholder: 'Select province',
      districtLabel: 'District / Khan',
      districtPlaceholder: 'Select district',
      communeLabel: 'Commune / Sangkat',
      communePlaceholder: 'Select commune',
    },
    q2: {
      category: 'Area Rainfall',
      title: 'Does your area often flood when it rains heavily?',
      options: {
        Often: 'Often',
        Sometimes: 'Sometimes',
        Rarely: 'Rarely',
        Never: 'Never',
        'Not sure': 'Not sure',
      },
    },
    q3: {
      category: 'Road History',
      title: 'Has the road you use to commute every day ever flooded?',
      options: {
        Yes: 'Yes',
        No: 'No',
        'Not sure': 'Not sure',
      },
      skippedNoticePrefix: 'Questions 4–8 are skipped because you selected',
      skippedNoticeSuffix:
        'Continue to Question 9 below if you know a nearby dry road, then submit.',
    },
    q4: {
      category: 'Interactive Flood Map',
      title: 'Which road or street was flooded?',
      subtitle:
        'Tap directly on the flooded road (not your home) on the map, then press Confirm.',
      importantPrefix: 'Important:',
      importantBody: 'Place the pin on the',
      importantBold: 'flooded road',
      importantAfter: ', NOT on your home.',
      mapInstruction:
        'Zoom or search for your area, tap the flooded road on the map to place a pin, and press Confirm.',
      mapConfirm: 'Confirm flooded road location',
      roadNameLabel: 'Road / street name (optional)',
      roadNamePlaceholder: 'e.g., Street 271 or National Road 1',
      descriptionLabel: 'Additional location description (optional)',
      descriptionPlaceholder: 'e.g., In front of the market or bridge',
      observedTitle: 'Which road or street have you once seen flooded?',
      observedSubtitle:
        'Optional — tap the map below to pin a road you once saw flooded, or leave blank.',
      observedProvideOption: 'Pin a road I once saw flooded',
      observedSkipOption: 'No, I have not seen any — Skip',
      observedMapInstruction:
        'Zoom or search for the area, tap the road you once saw flooded, and press Confirm.',
      observedMapConfirm: 'Confirm flooded road location',
    },
    q5: {
      category: 'Flood Month (Select All That Apply)',
      title: 'Which month(s) did the flooding happen?',
      subtitle:
        'You can choose multiple months in one year or switch years below to pick months across different years — or choose Not sure.',
      multiSelectTag: 'Multiple choices allowed',
      yearLabel: 'Year',
      yearHint: 'Switch years to add months from other years',
      selectedCountLabel: (count) =>
        `${count} month${count === 1 ? '' : 's'} selected`,
      clearAll: 'Clear all',
      months: [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
      ],
      notSure: 'Not sure',
    },
    q6: {
      category: 'Time Seen',
      title: 'When did you see it?',
      subtitle: 'Choose the time of day you saw the flooding.',
      options: {
        Morning: 'Morning',
        Afternoon: 'Afternoon',
        Evening: 'Evening',
        Night: 'Night',
        'Not sure': 'Not sure',
      },
    },
    q7: {
      category: 'Water Depth',
      title: 'How deep was the floodwater?',
      subtitle: 'Use the water-level bars to pick the closest match.',
      options: {
        'Ankle level': 'Ankle level',
        'Motorcycle wheel hub level': 'Motorcycle wheel hub level',
        'Motorcycle exhaust level': 'Motorcycle exhaust level',
        'Knee level': 'Knee level',
        'Motorcycle seat level': 'Motorcycle seat level',
        'Higher than motorcycle seat': 'Higher than motorcycle seat',
        'Not sure': 'Not sure',
      },
    },
    q8: {
      category: 'Flood Duration',
      title: 'How long did the water take to go away?',
      options: {
        'Less than 30 minutes': 'Less than 30 minutes',
        '30 minutes – 1 hour': '30 minutes – 1 hour',
        '1–3 hours': '1–3 hours',
        '3–6 hours': '3–6 hours',
        '6–12 hours': '6–12 hours',
        'More than 12 hours': 'More than 12 hours',
        'Not sure': 'Not sure',
      },
    },
    q9: {
      category: 'Other Flooded Road',
      title: 'Have you seen another road or street that also got flooded?',
      subtitle:
        'Optional — tap the button below to pin another flooded road on the map, or leave unselected.',
      provideOption: 'Pin another flooded road',
      skipOption: 'Skip — No other road',
      mapInstruction:
        'Zoom or search for the area, tap another flooded road you have seen, and press Confirm (or choose Skip above).',
      mapConfirm: 'Confirm other flooded road',
      roadNameLabel: 'Other flooded road name (optional)',
      roadNamePlaceholder: 'e.g., Street 63 or National Road 2',
    },
    qApp: {
      category: 'App Feedback',
      title:
        'How do you feel about a flood report app? Would you use it to track flooded roads if it existed?',
      subtitle:
        'Let us know if a real-time community flood map would help you avoid flooded streets.',
      options: {
        'Yes, definitely': 'Yes, definitely',
        'Probably yes': 'Probably yes',
        'Not sure': 'Not sure',
        'Probably not': 'Probably not',
        No: 'No',
      },
      commentLabel: 'Share your thoughts about a flood tracking app (optional)',
      commentPlaceholder:
        'e.g., Useful during heavy rain so I can take a dry route',
    },
    map: {
      loading: 'Loading interactive map of Cambodia...',
      searchPlaceholder: 'Search street, market, or area in Cambodia...',
      findArea: 'Find Area',
      searching: 'Searching...',
      noSearchResults:
        'No matching street or area found. Try a nearby district, market, or province name.',
      searchUnavailable:
        'Could not search right now. You can still zoom and pan on the map.',
      boundsClickWarning: 'Please tap a road inside Cambodia.',
      boundsDragWarning: 'Marker must stay inside Cambodia.',
      hintOverlay: 'Tap road to pin • Drag pin to adjust',
      confirmedLabel: 'Location confirmed for database',
      pendingLabel: 'Pin placed — drag to adjust or tap confirm',
      latShort: 'Lat',
      lngShort: 'Lng',
      clearButton: 'Clear',
      emptyHint:
        'No pin placed yet — tap directly on the road in the map above.',
    },
    validation: {
      qAge: 'Question 1: Please select your age group.',
      q1: 'Question 2: Please select your Province / Capital, District / Khan, and Commune / Sangkat.',
      q2: 'Question 3: Please select how often your area floods when it rains heavily.',
      q3: 'Question 4: Please select whether the road you use to commute every day has ever flooded.',
      q4Pin: 'Question 5: Please tap the flooded road on the map to place a pin.',
      q4Confirm:
        'Question 5: Please click "Confirm flooded road location" below the map.',
      q4RoadFrequency:
        'Question 5: Please select how often this pinned road floods.',
      q5Type:
        'Question 6: Please select which month the flooding happened, or choose "Not sure".',
      q5Date:
        'Question 6: Please select a valid month or choose "Not sure".',
      q5Future: 'Question 6: Flood month cannot be in the future.',
      q6: 'Question 7: Please select when you saw the flooding.',
      q7: 'Question 8: Please select how deep the floodwater was.',
      q8: 'Question 9: Please select how long the water took to go away.',
      q4ObservedChoice:
        'Question 5: Please pin a road you once saw flooded or choose Skip.',
      q9Choice:
        'Question 10: Please pin another flooded road or choose "Skip — No other road".',
      q9Confirm:
        'Question 10: Please click "Confirm other flooded road" below the map, or clear the pin.',
      q9RoadFrequency:
        'Question 10: Please select how often the other pinned road floods.',
      qApp: 'Please select whether you would use a flood report app.',
      generic: 'Please check your answers and try again.',
    },
    footer: {
      progressOf: (done, total) =>
        `${done} of ${total} questions answered`,
      incompleteHint: 'Complete all questions above before submitting.',
      submitButton: 'Submit Flood Report',
      submittingButton: 'Saving to Database...',
    },
    success: {
      title: 'Thank you! Your report was saved.',
      body: 'Every answer and map pin you shared has been saved directly to the database. Our team reviews community reports before marking them as verified.',
      referenceLabel: 'Database Reference ID',
      submitAnother: 'Submit Another Report',
    },
  },
  km: {
    brandSubtitle: 'Community Flood Map · ផែនទីផ្លូវលិចទឹកសហគមន៍',
    adminLink: 'Admin',
    heroBadge: '10 Short Questions · រក្សាទុកផ្ទាល់ទៅ Database',
    heroTitle: 'រាយការណ៍ផ្លូវលិចទឹក · Report Flooded Roads',
    heroDescription:
      'ឆ្លើយសំណួរខាងក្រោម និង tap the map ដើម្បីកំណត់ផ្លូវលិចទឹក។',
    privacyLine:
      '100% Anonymous — មិនសួរឈ្មោះ លេខទូរស័ព្ទ home address ឬ device GPS ឡើយ។',
    areaLoadError:
      'មិនអាចទាញយកទិន្នន័យតំបន់នៅកម្ពុជាបានទេ។ សូមផ្ទុកទំព័រឡើងវិញហើយព្យាយាមម្តងទៀត។',
    districtLoadError: 'មិនអាចទាញយកស្រុក/ខណ្ឌសម្រាប់ខេត្តនេះបានទេ។',
    communeLoadError: 'មិនអាចទាញយកឃុំ/សង្កាត់សម្រាប់ស្រុកនេះបានទេ។',
    submitGenericError:
      'មិនអាចបញ្ជូនរបាយការណ៍របស់អ្នកបានទេនៅពេលនេះ។ សូមព្យាយាមម្តងទៀត។',
    optionalTag: '(មិនបង្ខំ)',
    answeredHeading: 'សំណួរដែលបានឆ្លើយរួច',
    editButton: 'កែប្រែ',
    skippedLabel: 'បានរំលង',
    pathwayBadgeYes: 'ផ្លូវធ្វើដំណើរធ្លាប់លិចទឹក — បំពេញព័ត៌មានលម្អិត',
    pathwayBadgeObserved: 'ជម្រើសផ្សេង — រាយការណ៍ផ្លូវដែលអ្នកធ្លាប់ឃើញលិចទឹក',
    qAge: {
      category: 'ប្រជាសាស្ត្រ',
      title: 'តើអ្នកស្ថិតក្នុងក្រុមអាយុប៉ុន្មាន?',
      subtitle: 'ជួយឱ្យយើងយល់ពីអ្នកធ្វើដំណើរតាមផ្លូវលិចទឹក។',
      options: {
        'Under 18': 'ក្រោម ១៨ ឆ្នាំ',
        '18–25': '១៨–២៥ ឆ្នាំ',
        '26–35': '២៦–៣៥ ឆ្នាំ',
        '36–50': '៣៦–៥០ ឆ្នាំ',
        '51+': '៥១ ឆ្នាំឡើងទៅ',
        'Prefer not to say': 'មិនបង្ហាញ',
      },
    },
    roadFloodFrequency: {
      label: 'តើផ្លូវនេះលិចទឹកញឹកញាប់ប៉ុណ្ណា? *',
      options: {
        'Several times a year': 'ច្រើនដងក្នុងមួយឆ្នាំ',
        'Every rainy season': 'រាល់រដូវវស្សា',
        'Every year': 'រាល់ឆ្នាំ',
        'Every few years': 'រៀងរាល់ពីរបីឆ្នាំម្តង',
        'Only once': 'តែម្តងគត់',
        'Not sure': 'មិនប្រាកដ',
      },
    },
    q1: {
      category: 'តំបន់ទូទៅ',
      title: 'តើអ្នករស់នៅក្នុងតំបន់ណា?',
      subtitle:
        'សូមជ្រើសរើសតែតំបន់រស់នៅទូទៅប៉ុណ្ណោះ។ សូមកុំបញ្ចូលលេខផ្ទះ ឬអាសយដ្ឋានផ្ទះ។',
      provinceLabel: 'ខេត្ត / រាជធានី',
      provinceLoading: 'កំពុងទាញយកទិន្នន័យ...',
      provincePlaceholder: 'ជ្រើសរើសខេត្ត / រាជធានី',
      districtLabel: 'ស្រុក / ខណ្ឌ / ក្រុង',
      districtPlaceholder: 'ជ្រើសរើសស្រុក / ខណ្ឌ',
      communeLabel: 'ឃុំ / សង្កាត់',
      communePlaceholder: 'ជ្រើសរើសឃុំ / សង្កាត់',
    },
    q2: {
      category: 'ស្ថានភាពភ្លៀង',
      title: 'តើតំបន់របស់អ្នកតែងតែលិចទឹកពេលមានភ្លៀងធ្លាក់ខ្លាំងដែរឬទេ?',
      options: {
        Often: 'ញឹកញាប់',
        Sometimes: 'ម្តងម្កាល',
        Rarely: 'កម្រ',
        Never: 'មិនដែល',
        'Not sure': 'មិនប្រាកដ',
      },
    },
    q3: {
      category: 'ប្រវត្តិផ្លូវ',
      title: 'តើផ្លូវដែលអ្នកប្រើសម្រាប់ធ្វើដំណើរជារៀងរាល់ថ្ងៃធ្លាប់លិចទឹកដែរឬទេ?',
      options: {
        Yes: 'ធ្លាប់',
        No: 'មិនធ្លាប់',
        'Not sure': 'មិនប្រាកដ',
      },
      skippedNoticePrefix: 'សំណួរទី ៤–៨ ត្រូវបានរំលង ដោយសារអ្នកបានជ្រើសរើស',
      skippedNoticeSuffix:
        'សូមបន្តទៅសំណួរទី ៩ ខាងក្រោម ប្រសិនបើអ្នកស្គាល់ផ្លូវស្ងួតនៅក្បែរនោះ រួចចុចបញ្ជូន។',
    },
    q4: {
      category: 'ផែនទីផ្លូវលិចទឹក',
      title: 'តើផ្លូវ ឬវិថីមួយណាដែលបានលិចទឹក?',
      subtitle:
        'ចុចលើផ្លូវដែលលិចទឹកនៅលើផែនទី (មិនមែនផ្ទះរបស់អ្នកទេ) រួចចុចបញ្ជាក់។',
      importantPrefix: 'សំខាន់៖',
      importantBody: 'សូមដាក់ម្ជុលនៅលើ',
      importantBold: 'ផ្លូវដែលលិចទឹក',
      importantAfter: ' មិនមែននៅលើផ្ទះរបស់អ្នកទេ។',
      mapInstruction:
        'ពង្រីក ឬស្វែងរកតំបន់របស់អ្នក ចុចលើផ្លូវដែលលិចទឹកដើម្បីដាក់ម្ជុល រួចចុចបញ្ជាក់ទីតាំង។',
      mapConfirm: 'បញ្ជាក់ទីតាំងផ្លូវលិចទឹក',
      roadNameLabel: 'ឈ្មោះផ្លូវ / វិថី (បើមាន)',
      roadNamePlaceholder: 'ឧ. ផ្លូវ ២៧១ ឬផ្លូវជាតិលេខ ១',
      descriptionLabel: 'ការពិពណ៌នាទីតាំងបន្ថែម (បើមាន)',
      descriptionPlaceholder: 'ឧ. នៅមុខផ្សារ ឬក្បែរស្ពាន',
      observedTitle: 'តើផ្លូវ ឬវិថីមួយណាដែលអ្នកធ្លាប់បានឃើញលិចទឹក?',
      observedSubtitle:
        'មិនបង្ខំ — ចុចលើផែនទីខាងក្រោមដើម្បីដាក់ម្ជុលលើផ្លូវដែលអ្នកធ្លាប់ឃើញលិចទឹក ឬទុកចោល។',
      observedProvideOption: 'កំណត់ផ្លូវដែលខ្ញុំធ្លាប់ឃើញលិចទឹក',
      observedSkipOption: 'ទេ ខ្ញុំមិនធ្លាប់ឃើញទេ — រំលង',
      observedMapInstruction:
        'ពង្រីក ឬស្វែងរកតំបន់ ចុចលើផ្លូវដែលអ្នកធ្លាប់ឃើញលិចទឹក រួចចុចបញ្ជាក់ទីតាំង។',
      observedMapConfirm: 'បញ្ជាក់ទីតាំងផ្លូវលិចទឹក',
    },
    q5: {
      category: 'ខែលិចទឹក (អាចជ្រើសរើសច្រើន)',
      title: 'តើការលិចទឹកកើតឡើងនៅខែណាខ្លះ?',
      subtitle:
        'អ្នកអាចជ្រើសរើសខែច្រើនក្នុងឆ្នាំតែមួយ ឬប្តូរឆ្នាំខាងក្រោមដើម្បីរើសខែឆ្លងឆ្នាំបាន — ឬជ្រើសរើស មិនប្រាកដ។',
      multiSelectTag: 'អាចជ្រើសរើសច្រើនចម្លើយ',
      yearLabel: 'ឆ្នាំ',
      yearHint: 'ប្តូរឆ្នាំដើម្បីជ្រើសរើសខែពីឆ្នាំផ្សេងទៀត',
      selectedCountLabel: (count) => `បានជ្រើសរើស ${count} ខែ`,
      clearAll: 'សម្អាតទាំងអស់',
      months: [
        'ខែ ១ (មករា)',
        'ខែ ២ (កុម្ភៈ)',
        'ខែ ៣ (មីនា)',
        'ខែ ៤ (មេសា)',
        'ខែ ៥ (ឧសភា)',
        'ខែ ៦ (មិថុនា)',
        'ខែ ៧ (កក្កដា)',
        'ខែ ៨ (សីហា)',
        'ខែ ៩ (កញ្ញា)',
        'ខែ ១០ (តុលា)',
        'ខែ ១១ (វិច្ឆិកា)',
        'ខែ ១២ (ធ្នូ)',
      ],
      notSure: 'មិនប្រាកដ',
    },
    q6: {
      category: 'ពេលវេលា',
      title: 'តើអ្នកបានឃើញការលិចទឹកនៅពេលណា?',
      subtitle: 'សូមជ្រើសរើសពេលវេលានៃថ្ងៃដែលអ្នកបានឃើញទឹកលិច។',
      options: {
        Morning: 'ពេលព្រឹក',
        Afternoon: 'ពេលរសៀល',
        Evening: 'ពេលល្ងាច',
        Night: 'ពេលយប់',
        'Not sure': 'មិនប្រាកដ',
      },
    },
    q7: {
      category: 'ជម្រៅទឹក',
      title: 'តើទឹកលិចមានជម្រៅប៉ុន្មាន?',
      subtitle: 'សូមមើលកម្រិតទឹកដើម្បីជ្រើសរើសចម្លើយដែលជិតបំផុត។',
      options: {
        'Ankle level': 'ត្រឹមកជើង',
        'Motorcycle wheel hub level': 'ត្រឹមដុំកង់ម៉ូតូ',
        'Motorcycle exhaust level': 'ត្រឹមបំពង់ស៊ីម៉ាំងម៉ូតូ',
        'Knee level': 'ត្រឹមជង្គង់',
        'Motorcycle seat level': 'ត្រឹមកែបម៉ូតូ',
        'Higher than motorcycle seat': 'ខ្ពស់ជាងកែបម៉ូតូ',
        'Not sure': 'មិនប្រាកដ',
      },
    },
    q8: {
      category: 'រយៈពេលលិចទឹក',
      title: 'តើទឹកត្រូវការពេលប៉ុន្មានដើម្បីស្រកទៅវិញ?',
      options: {
        'Less than 30 minutes': 'តិចជាង ៣០ នាទី',
        '30 minutes – 1 hour': '៣០ នាទី – ១ ម៉ោង',
        '1–3 hours': '១–៣ ម៉ោង',
        '3–6 hours': '៣–៦ ម៉ោង',
        '6–12 hours': '៦–១២ ម៉ោង',
        'More than 12 hours': 'លើសពី ១២ ម៉ោង',
        'Not sure': 'មិនប្រាកដ',
      },
    },
    q9: {
      category: 'ផ្លូវលិចទឹកផ្សេងទៀត',
      title: 'តើអ្នកធ្លាប់ឃើញផ្លូវ ឬវិថីផ្សេងទៀតដែលលិចទឹកដែរឬទេ?',
      subtitle:
        'មិនបង្ខំ — ចុចប៊ូតុងខាងក្រោមដើម្បីដាក់ម្ជុលលើផ្លូវលិចទឹកមួយទៀត ឬមិនបាច់ជ្រើសរើស។',
      provideOption: 'កំណត់ផ្លូវលិចទឹកមួយទៀត',
      skipOption: 'រំលង — មិនមានទេ',
      mapInstruction:
        'ពង្រីក ឬស្វែងរកតំបន់ ចុចលើផ្លូវផ្សេងទៀតដែលលិចទឹក រួចចុចបញ្ជាក់ (ឬជ្រើសរើស រំលង ខាងលើ)។',
      mapConfirm: 'បញ្ជាក់ទីតាំងផ្លូវលិចទឹកមួយទៀត',
      roadNameLabel: 'ឈ្មោះផ្លូវលិចទឹកផ្សេងទៀត (បើមាន)',
      roadNamePlaceholder: 'ឧ. ផ្លូវ ៦៣ ឬផ្លូវជាតិលេខ ២',
    },
    qApp: {
      category: 'មតិយោបល់លើកម្មវិធី',
      title:
        'តើអ្នកយល់យ៉ាងណាចំពោះកម្មវិធីរាយការណ៍ទឹកលិច? តើអ្នកនឹងប្រើវាដើម្បីតាមដានផ្លូវលិចទឹកដែរឬទេ ប្រសិនបើមាន?',
      subtitle:
        'ប្រាប់យើងថាតើផែនទីតាមដានផ្លូវលិចទឹកក្នុងសហគមន៍អាចជួយការធ្វើដំណើររបស់អ្នកដែរឬទេ។',
      options: {
        'Yes, definitely': 'បាទ/ចាស ប្រាកដជាប្រើ',
        'Probably yes': 'ប្រហែលជាប្រើ',
        'Not sure': 'មិនប្រាកដ',
        'Probably not': 'ប្រហែលជាមិនប្រើ',
        No: 'ទេ មិនប្រើទេ',
      },
      commentLabel: 'ចែករំលែកមតិយោបល់បន្ថែមរបស់អ្នក (បើមាន)',
      commentPlaceholder: 'ឧ. មានប្រយោជន៍ពេលភ្លៀងធ្លាក់ ដើម្បីងាយរកផ្លូវស្ងួត',
    },
    map: {
      loading: 'កំពុងផ្ទុកផែនទីកម្ពុជា...',
      searchPlaceholder: 'ស្វែងរកផ្លូវ ផ្សារ ឬតំបន់នៅកម្ពុជា...',
      findArea: 'ស្វែងរក',
      searching: 'កំពុងស្វែងរក...',
      noSearchResults:
        'រកមិនឃើញផ្លូវ ឬតំបន់ដែលត្រូវគ្នាទេ។ សូមសាកល្បងឈ្មោះស្រុក ផ្សារ ឬខេត្តក្បែរនោះ។',
      searchUnavailable:
        'មិនអាចស្វែងរកបាននៅពេលនេះទេ។ អ្នកនៅតែអាចពង្រីក និងរំកិលលើផែនទីបាន។',
      boundsClickWarning: 'សូមចុចលើផ្លូវនៅក្នុងប្រទេសកម្ពុជា។',
      boundsDragWarning: 'ម្ជុលត្រូវតែស្ថិតនៅក្នុងប្រទេសកម្ពុជា។',
      hintOverlay: 'ចុចលើផ្លូវដើម្បីដាក់ម្ជុល • អូសដើម្បីកែសម្រួល',
      confirmedLabel: 'បានបញ្ជាក់ទីតាំងសម្រាប់មូលដ្ឋានទិន្នន័យ',
      pendingLabel: 'បានដាក់ម្ជុល — អូសដើម្បីកែ ឬចុចបញ្ជាក់',
      latShort: 'រយៈទទឹង',
      lngShort: 'រយៈបណ្តោយ',
      clearButton: 'សម្អាត',
      emptyHint:
        'មិនទាន់មានម្ជុលនៅឡើយទេ — សូមចុចផ្ទាល់លើផ្លូវក្នុងផែនទីខាងលើ។',
    },
    validation: {
      qAge: 'សំណួរទី ១៖ សូមជ្រើសរើសក្រុមអាយុរបស់អ្នក។',
      q1: 'សំណួរទី ២៖ សូមជ្រើសរើស ខេត្ត/រាជធានី ស្រុក/ខណ្ឌ និង ឃុំ/សង្កាត់ របស់អ្នក។',
      q2: 'សំណួរទី ៣៖ សូមជ្រើសរើសថាតើតំបន់របស់អ្នកលិចទឹកញឹកញាប់ប៉ុណ្ណា។',
      q3: 'សំណួរទី ៤៖ សូមជ្រើសរើសថាតើផ្លូវដែលអ្នកប្រើសម្រាប់ធ្វើដំណើរជារៀងរាល់ថ្ងៃធ្លាប់លិចទឹកដែរឬទេ។',
      q4Pin: 'សំណួរទី ៥៖ សូមចុចលើផ្លូវលិចទឹកនៅលើផែនទីដើម្បីដាក់ម្ជុល។',
      q4Confirm:
        'សំណួរទី ៥៖ សូមចុចប៊ូតុង "បញ្ជាក់ទីតាំងផ្លូវលិចទឹក" នៅខាងក្រោមផែនទី។',
      q4RoadFrequency:
        'សំណួរទី ៥៖ សូមជ្រើសរើសថាតើផ្លូវនេះលិចទឹកញឹកញាប់ប៉ុណ្ណា។',
      q5Type:
        'សំណួរទី ៦៖ សូមជ្រើសរើសខែដែលទឹកលិច ឬជ្រើសរើស "មិនប្រាកដ"។',
      q5Date:
        'សំណួរទី ៦៖ សូមជ្រើសរើសខែ ឬជ្រើសរើស "មិនប្រាកដ"។',
      q5Future: 'សំណួរទី ៦៖ ខែលិចទឹកមិនអាចនៅពេលអនាគតបានទេ។',
      q6: 'សំណួរទី ៧៖ សូមជ្រើសរើសពេលវេលាដែលអ្នកបានឃើញការលិចទឹក។',
      q7: 'សំណួរទី ៨៖ សូមជ្រើសរើសជម្រៅទឹកលិច។',
      q8: 'សំណួរទី ៩៖ សូមជ្រើសរើសរយៈពេលដែលទឹកស្រកទៅវិញ។',
      q4ObservedChoice:
        'សំណួរទី ៥៖ សូមកំណត់ផ្លូវដែលអ្នកធ្លាប់ឃើញលិចទឹក ឬជ្រើសរើស រំលង។',
      q9Choice:
        'សំណួរទី ១០៖ សូមកំណត់ផ្លូវលិចទឹកមួយទៀត ឬជ្រើសរើស "រំលង — មិនមានទេ"។',
      q9Confirm:
        'សំណួរទី ១០៖ សូមចុច "បញ្ជាក់ទីតាំងផ្លូវលិចទឹកមួយទៀត" នៅខាងក្រោមផែនទី ឬសម្អាតម្ជុល។',
      q9RoadFrequency:
        'សំណួរទី ១០៖ សូមជ្រើសរើសថាតើផ្លូវលិចទឹកផ្សេងទៀតនេះលិចទឹកញឹកញាប់ប៉ុណ្ណា។',
      qApp: 'សូមជ្រើសរើសថាតើអ្នកនឹងប្រើកម្មវិធីរាយការណ៍ទឹកលិចដែរឬទេ។',
      generic: 'សូមពិនិត្យចម្លើយរបស់អ្នក ហើយព្យាយាមម្តងទៀត។',
    },
    footer: {
      progressOf: (done, total) =>
        `បានឆ្លើយ ${done} ក្នុងចំណោម ${total} សំណួរ`,
      incompleteHint: 'សូមឆ្លើយសំណួរទាំងអស់ខាងលើមុនពេលបញ្ជូន។',
      submitButton: 'បញ្ជូនរបាយការណ៍',
      submittingButton: 'កំពុងរក្សាទុក...',
    },
    success: {
      title: 'សូមអរគុណ! របាយការណ៍របស់អ្នកត្រូវបានរក្សាទុក។',
      body: 'ចម្លើយ និងទីតាំងម្ជុលលើផែនទីទាំងអស់ត្រូវបានរក្សាទុកទៅក្នុងមូលដ្ឋានទិន្នន័យ។ ក្រុមការងារនឹងពិនិត្យមើលរបាយការណ៍មុនពេលបញ្ជាក់ជាផ្លូវការ។',
      referenceLabel: 'លេខកូដយោងក្នុងមូលដ្ឋានទិន្នន័យ',
      submitAnother: 'បញ្ជូនរបាយការណ៍មួយទៀត',
    },
  },
};
