import { db } from "./firebase";
import { collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc } from "firebase/firestore";
import React, { useState, useEffect, useMemo } from "react";

// ==========================================
// ১. কনফিগারেশন (বিকাশ, নগদ ও এডমিন তথ্য)
// ==========================================
const APP_CONFIG = {
  appName: "নির্মাণ-জোন",
  tagline: "মালিক, মিস্ত্রি ও নির্মাণ সামগ্রীর বিশ্বস্ত ডিজিটাল প্ল্যাটফর্ম",
  feeAmount: 50,
  validityDays: 90,
  bkashNumber: "01920098340", // আপনার বিকাশ পার্সোনাল নম্বর বসান
  nagadNumber: "01920098340", // আপনার নগদ পার্সোনাল নম্বর বসান
  adminPhone: "01920098340",  // আপনার এডমিন মোবাইল নম্বর বসান
};
const FREE_FOREVER_NUMBERS = ["01944121530"]; // আপনার নিজের ফ্রি নম্বর এখানে দিন

const normalizePhone = (phone = "") => String(phone).replace(/\D/g, "");

const isFreeForeverPhone = (phone = "") => {
  const cleanTarget = normalizePhone(phone);
  if (!cleanTarget) return false;
  return FREE_FOREVER_NUMBERS.some(
    (num) => normalizePhone(num) === cleanTarget
  );
};

const getEffectiveFeeAmount = (phone = "") => {
  return isFreeForeverPhone(phone) ? 0 : Number(APP_CONFIG.feeAmount) || 50;
};
// ==========================================
// ২. সমস্ত মিস্ত্রির তালিকা (MISTRI_LIST)
// ==========================================
const MISTRI_PROFESSIONS = [
  "রাজমিস্ত্রি",
  "হেল্পার / জোগালি",
  "সেন্টারিং মিস্ত্রি",
  "ইঞ্জিনিয়ারিং ওয়ার্কশপ",
  "ইলেকট্রিশিয়ান / বিদ্যুৎ মিস্ত্রি",
  "প্লাম্বার / স্যানিটারি মিস্ত্রি",
  "ডিপ টিউবওয়েল মিস্ত্রি",
  "টাইলস ও মার্বেল মিস্ত্রি",
  "রংমিস্ত্রি / পেইন্টার",
  "কাঠমিস্ত্রি / ফার্নিচার কার্পেন্টার",
  "থাই অ্যালুমিনিয়াম ও গ্লাস মিস্ত্রি",
  "জিপসাম ও সিলিং ডেকোরেশন মিস্ত্রি",
  "এসি ও ফ্রিজ টেকনিশিয়ান",
  "সিসিটিভি ও নেটওয়ার্ক টেকনিশিয়ান",
  "সোলার প্যানেল মিস্ত্রি",
  "স্টিলের আলমারির মিস্ত্রি",
  "চেয়ার ও ডাইনিং টেবিল সেটিং মেটাল",
  "সোফা সেট মিস্ত্রি",
  "পাইলিং (গাব গাছের পাইলিং সহ)",
  "ডেকোরেটর ও ডেকোরেশন সার্ভিস",
  "লেজার কাটিং (মেটাল)",
  "লেজার কাটিং (কাঠ)",
  "ঢালাই ফর্মা ভাড়া সার্ভিস",
  "সেন্টারিং / শাটারিং সামগ্রী ভাড়া (বাঁশ, কাঠ, স্টিল প্রপস)",
  "ইট ভাঙ্গানো গাড়ি / ক্রাশার সার্ভিস",
];

// ==========================================
// ৩. অন্যান্য সার্ভিস প্রোভাইডার (মিস্ত্রি ও দোকান বাদে)
// ==========================================
const OTHER_SERVICE_PROFESSIONS = [
  "ইঞ্জিনিয়ার / সিভিল ইঞ্জিনিয়ার",
  "আর্কিটেক্ট / নকশাবিদ",
  "ঠিকাদার / কন্ট্রাক্টর",
  "ইন্টেরিয়র ডিজাইনার",
  "সার্ভেয়ার / আমিন",
  "সয়েল টেস্ট ইঞ্জিনিয়ার",
  "ইট-বালু-সিমেন্ট পরিবহন / ট্রাক ভাড়া",
  "ভেকু / এক্সকাভেটর ভাড়া",
  "ক্রেন / হাইড্রা ও ডাম্প ট্রাক ভাড়া",
    "লিফট / এলিভেটর সার্ভিস ও টেকনিশিয়ান",
  "জেনারেটর ও মিক্সচার মেশিন ভাড়া",
  "ডেভেলপার কোম্পানি / রিয়েল এস্টেট",
];

// সব সার্ভিস প্রোভাইডার পেশা একসাথে
const ALL_PROVIDER_PROFESSIONS = [
  ...MISTRI_PROFESSIONS,
  ...OTHER_SERVICE_PROFESSIONS,
];

// ==========================================
// ৪. সমস্ত নির্মাণ সামগ্রী পণ্যের তালিকা
// ==========================================
const MATERIAL_CATEGORIES = [
  "সিমেন্ট",
  "রড",
  "ইট",
  "বালু",
  "পাথর",
  "MS বার",
  "MS পাতি",
  "MS অ্যাঙ্গেল",
  "MS পাইপ",
  "MS বক্স",
  "MS ইউ চ্যানেল",
  "MS প্লেট",
  "GI পাইপ",
  "GI বক্স",
  "GI পাতি",
  "GI এঙ্গেল",
  "GI প্লেন সিট",
  "GI ডিজাইন সিট",
  "সার্টার তৈরির পর্দা (ও যাবতীয় মালামাল)",
  "SS পাইপ",
  "SS বক্স",
  "SS পাতি",
  "SS এঙ্গেল",
  "SS প্লেন সিট (ও যাবতীয় মালামাল)",
  "NC রং ও যাবতীয় মালামাল",
  "হার্ডওয়ার সামগ্রী",
  "ওয়েল্ডিং মেশিন",
  "গ্র্যান্ডিং মেশিন",
  "কাটার মেশিন",
  "কৃষি যন্ত্রপাতি মেশিন",
  "নাট ও নাট বোল্ট",
  "বেয়ারিং",
  "টাইলস ও স্যানিটারি ওয়্যার",
  "রং ও ওয়াল পুটি",
  "ইলেকট্রিক কেবল ও সুইচ-সকেট",
  "পাইপ ও ফিটিংস - পিভিসি/জিআই",
  "দরজা ও জানালা - কাঠ/প্লাস্টিক/স্টিল",
  "থাই অ্যালুমিনিয়াম ও গ্লাস",
  "হার্ডওয়্যার ও স্ক্রু-পেরেক",
  "টিন ও ঢেউটিন",
  "পানির ট্যাংক ও পাম্প মোটর",
  "সিসিটিভি ও সিকিউরিটি সরঞ্জাম",
  "সোলার প্যানেল ও ইনভার্টার",
  "জিপসাম বোর্ড ও ফলস সিলিং",
  "ওয়াটারপ্রুফিং কেমিক্যাল",
    "ব্লক ইট / হল ব্লক ও পেভিং টাইলস",
  "রেডিমিক্স কংক্রিট",
  "কাঠ ও টিম্বার (সেগুন, মেহগনি, গর্জন)",
  "প্লাইউড, পার্টিকেল বোর্ড ও মেলামাইন বোর্ড",
  "ওয়েল্ডিং রড ও কাটিং ডিস্ক",
  "গেট ও গ্রিলের রেডিমেড ডিজাইন মালামাল",
  "মেটাল ও উড টুলস ও যন্ত্রপাতি দোকান (কাঠ ও লোহার কাজের সরঞ্জাম)",
  "ইভেন্ট/ডেকোরেটর সামগ্রী ভাড়া বা সরবরাহ",
];

// ==========================================
// ৫. অ্যাপ ব্যবহারের নিয়মাবলী (Rules)
// ==========================================
const APP_RULES = [
  "১. মালিক / মহাজনদের জন্য, অ্যাকাউন্ট খোলা ও কাজের পোস্ট দেওয়া সম্পূর্ণ ফ্রি।",
    "২. মিস্ত্রি, দোকানদার ও অন্যান্য সার্ভিস প্রোভাইডারদের জন্য পছন্দমতো প্যাকেজ রয়েছে (৩ মাস ৫০৳, ১ বছর ১৫০৳, ২ বছর ২৫০৳, ৩ বছর ৩৫০৳ ও ৫ বছর ৫০০৳)।",
   "৩. রেজিস্ট্রেশন করার পর প্রোফাইলে গিয়ে পছন্দমতো প্যাকেজ সিলেক্ট করে বিকাশ বা নগদে সেন্ড মানি করে ট্রানজেকশন তথ্য দিলে অ্যাডমিন যাচাই করে অ্যাকাউন্ট কানেক্ট করে দেবেন।",
  "৪. মালিক/মহাজনরা কাজ শেষ হয়ে গেলে অবশ্যই কাজের পোস্টটি ডিলিট করবেন, যাতে অপ্রয়োজনীয় ফোন কল না আসে।",
  "৫. কোনো ভুয়া তথ্য, প্রতারণা বা অসদাচরণ প্রমাণিত হলে অ্যাডমিন অ্যাকাউন্ট ব্লক বা স্থায়ীভাবে ডিলিট করার অধিকার সংরক্ষণ করেন।",
];
// ==========================================
// ৬. বাংলাদেশের ৮টি বিভাগ ও ৬৪টি জেলার তালিকা
// ==========================================
const DIVISIONS_DATA = {
  খুলনা: [
    "খুলনা",
    "বাগেরহাট",
    "যশোর",
    "সাতক্ষীরা",
    "ঝিনাইদহ",
    "কুষ্টিয়া",
    "চুয়াডাঙ্গা",
    "মাগুরা",
    "নড়াইল",
    "মেহেরপুর",
  ],
  ঢাকা: [
    "ঢাকা",
    "গাজীপুর",
    "নারায়ণগঞ্জ",
    "নরসিংদী",
    "মানিকগঞ্জ",
    "মুন্সীগঞ্জ",
    "টাঙ্গাইল",
    "কিশোরগঞ্জ",
    "ফরিদপুর",
    "গোপালগঞ্জ",
    "মাদারীপুর",
    "রাজবাড়ী",
    "শরীয়তপুর",
  ],
  চট্টগ্রাম: [
    "চট্টগ্রাম",
    "কক্সবাজার",
    "কুমিল্লা",
    "ব্রাহ্মণবাড়িয়া",
    "চাঁদপুর",
    "নোয়াখালী",
    "ফেনী",
    "লক্ষ্মীপুর",
    "রাঙ্গামাটি",
    "খাগড়াছড়ি",
    "বান্দরবান",
  ],
  রাজশাহী: [
    "রাজশাহী",
    "বগুড়া",
    "পাবনা",
    "সিরাজগঞ্জ",
    "নওগাঁ",
    "নাটোর",
    "চাঁপাইনবাবগঞ্জ",
    "জয়পুরহাট",
  ],
  রংপুর: [
    "রংপুর",
    "দিনাজপুর",
    "গাইবান্ধা",
    "কুড়িগ্রাম",
    "লালমনিরহাট",
    "নীলফামারী",
    "ঠাকুরগাঁও",
    "পঞ্চগড়",
  ],
  বরিশাল: [
    "বরিশাল",
    "পটুয়াখালী",
    "ভোলা",
    "পিরোজপুর",
    "বরগুনা",
    "ঝালকাঠি",
  ],
  সিলেট: [
    "সিলেট",
    "সুনামগঞ্জ",
    "হবিগঞ্জ",
    "মৌলভীবাজার",
  ],
  ময়মনসিংহ: [
    "ময়মনসিংহ",
    "জামালপুর",
    "নেত্রকোণা",
    "শেরপুর",
  ],
};

const ALL_DIVISIONS = Object.keys(DIVISIONS_DATA);
    // ==========================================
// ৭. থানা / উপজেলা তালিকা (অংশ ১: ঢাকা ও চট্টগ্রাম)
// ==========================================
const UPAZILAS_DATA = {
  // --- ঢাকা বিভাগ ---
  ঢাকা: [
    "সাভার",
    "ধামরাই",
    "কেরানীগঞ্জ",
    "নবাবগঞ্জ",
    "দোহার",
    "তেজগাঁও",
    "মিরপুর",
    "মোহাম্মদপুর",
    "ধানমন্ডি",
    "গুলশান",
    "উত্তরা",
    "যাত্রাবাড়ী",
  ],
  গাজীপুর: ["গাজীপুর সদর", "কালিয়াকৈর", "কাপাসিয়া", "শ্রীপুর", "কালীগঞ্জ"],
  নারায়ণগঞ্জ: [
    "নারায়ণগঞ্জ সদর",
    "আড়াইহাজার",
    "সোনারগাঁও",
    "বন্দর",
    "রূপগঞ্জ",
  ],
  নরসিংদী: [
    "নরসিংদী সদর",
    "পলাশ",
    "বেলাবো",
    "মনোহরদী",
    "শিবপুর",
    "রায়পুরা",
  ],
  মানিকগঞ্জ: [
    "মানিকগঞ্জ সদর",
    "সিংগাইর",
    "শিবালয়",
    "সাটুরিয়া",
    "হরিরামপুর",
    "ঘিওর",
    "দৌলতপুর",
  ],
  মুন্সীগঞ্জ: [
    "মুন্সীগঞ্জ সদর",
    "শ্রীনগর",
    "সিরাজদিখান",
    "লৌহজং",
    "টঙ্গীবাড়ী",
    "গজারিয়া",
  ],
  কিশোরগঞ্জ: [
    "কিশোরগঞ্জ সদর",
    "হোসেনপুর",
    "করিমগঞ্জ",
    "তাড়াইল",
    "পাকুন্দিয়া",
    "কটিয়াদী",
    "ভৈরব",
    "কুলিয়ারচর",
    "বাজিতপুর",
    "ইটনা",
    "মিঠামইন",
    "অষ্টগ্রাম",
    "নিকলী",
  ],
  টাঙ্গাইল: [
    "টাঙ্গাইল সদর",
    "সখিপুর",
    "বাসাইল",
    "মধুপুর",
    "ঘাটাইল",
    "কালিহাতী",
    ],
  
  // --- ঢাকা বিভাগ ---
  ঢাকা: [
    "সাভার",
    "ধামরাই",
    "কেরানীগঞ্জ",
    "নবাবগঞ্জ",
    "দোহার",
    "ধানমন্ডি",
    "গুলশান",
    "বনানী",
    "উত্তরা পূর্ব",
    "উত্তরা পশ্চিম",
    "মিরপুর মডেল",
    "পল্লবী",
    "মোহাম্মদপুর",
    "তেজগাঁও",
    "রমনা",
    "মতিঝিল",
    "পল্টন",
    "শাহবাগ",
    "লালবাগ",
    "কোতোয়ালি",
    "সূত্রাপুর",
    "ওয়ারী",
    "যাত্রাবাড়ী",
    "ডেমরা",
    "শ্যামপুর",
    "কদমতলী",
    "বাড্ডা",
    "ভাটারা",
    "রামপুরা",
    "খিলগাঁও",
    "সবুজবাগ",
    "মুগদা",
    "খিলক্ষেত",
    "তুরাগ",
    "বিমানবন্দর",
    "দক্ষিণখান",
    "উত্তরখান",
    "কাফরুল",
    "ভাষানটেক",
    "ক্যান্টনমেন্ট",
    "দারুস সালাম",
    "শাহ আলী",
    "রূপনগর",
    "আদাবর",
    "শেরেবাংলা নগর",
    "হাজারীবাগ",
    "নিউমার্কেট",
    "কলাবাগান",
    "চকবাজার",
    "বংশাল",
    "গেন্ডারিয়া",
    "কামরাঙ্গীরচর",
    "তেজগাঁও শিল্পাঞ্চল",
    "হাতিরঝিল",
  ],
  গাজীপুর: [
    "গাজীপুর সদর",
    "কালিয়াকৈর",
    "কাপাসিয়া",
    "শ্রীপুর",
    "কালীগঞ্জ",
    "গাজীপুর সদর মেট্রো",
    "টঙ্গী পূর্ব",
    "টঙ্গী পশ্চিম",
    "গাছা",
    "পূবাইল",
    "কোনাবাড়ী",
    "কাশিমপুর",
    "বাসন",
  ],
  নারায়ণগঞ্জ: [
    "নারায়ণগঞ্জ সদর",
    "আড়াইহাজার",
    "সোনারগাঁও",
    "বন্দর",
    "রূপগঞ্জ",
  ],
  নরসিংদী: [
    "নরসিংদী সদর",
    "পলাশ",
    "বেলাবো",
    "মনোহরদী",
    "শিবপুর",
    "রায়পুরা",
  ],
  মানিকগঞ্জ: [
    "মানিকগঞ্জ সদর",
    "সিংগাইর",
    "শিবালয়",
    "সাটুরিয়া",
    "হরিরামপুর",
    "ঘিওর",
    "দৌলতপুর",
  ],
  মুন্সীগঞ্জ: [
    "মুন্সীগঞ্জ সদর",
    "শ্রীনগর",
    "সিরাজদিখান",
    "লৌহজং",
    "টঙ্গীবাড়ী",
    "গজারিয়া",
  ],
  কিশোরগঞ্জ: [
    "কিশোরগঞ্জ সদর",
    "হোসেনপুর",
    "করিমগঞ্জ",
    "তাড়াইল",
    "পাকুন্দিয়া",
    "কটিয়াদী",
    "ভৈরব",
    "কুলিয়ারচর",
    "বাজিতপুর",
    "ইটনা",
    "মিঠামইন",
    "অষ্টগ্রাম",
    "নিকলী",
  ],
  টাঙ্গাইল: [
    "টাঙ্গাইল সদর",
    "সখিপুর",
    "বাসাইল",
    "মধুপুর",
    "ঘাটাইল",
    "কালিহাতী",
    "নাগরপুর",
    "মির্জাপুর",
    "গোপালপুর",
    "দেলদুয়ার",
    "ভূঞাপুর",
    "ধনবাড়ী",
  ],
  ফরিদপুর: [
    "ফরিদপুর সদর",
    "মধুখালী",
    "বোয়ালমারী",
    "আলফাডাঙ্গা",
    "চরভদ্রাসন",
    "নগরকান্দা",
    "সালথা",
    "সদরপুর",
    "ভাঙ্গা",
  ],
  রাজবাড়ী: ["রাজবাড়ী সদর", "গোয়ালন্দ", "পাংশা", "বালিয়াকান্দি", "কালুখালী"],
  মাদারীপুর: ["মাদারীপুর সদর", "শিবচর", "কালকিনি", "রাজৈর", "ডাসার"],
  শরীয়তপুর: [
    "শরীয়তপুর সদর",
    "নড়িয়া",
    "জাজিরা",
    "ভেদরগঞ্জ",
    "ডামুড্যা",
    "গোসাইরহাট",
  ],
  গোপালগঞ্জ: [
    "গোপালগঞ্জ সদর",
    "কাশিয়ানী",
    "মুকসুদপুর",
    "টুঙ্গিপাড়া",
    "কোটালীপাড়া",
  ],

  // --- চট্টগ্রাম বিভাগ ---
  চট্টগ্রাম: [
    "সীতাকুণ্ড",
    "মীরসরাই",
    "সন্দ্বীপ",
    "ফটিকছড়ি",
    "হাটহাজারী",
    "রাউজান",
    "রাঙ্গুনিয়া",
    "বোয়ালখালী",
    "পটিয়া",
    "চন্দনাইশ",
    "সাতকানিয়া",
    "লোহাগাড়া",
    "বাঁশখালী",
    "আনোয়ারা",
  ],
  কক্সবাজার: [
    "কক্সবাজার সদর",
    "রামু",
    "উখিয়া",
    "টেকনাফ",
    "চকরিয়া",
    "পেকুয়া",
    "মহেশখালী",
    "কুতুবদিয়া",
  ],
  কুমিল্লা: [
    "কুমিল্লা আদর্শ সদর",
    "কুমিল্লা সদর দক্ষিণ",
    "বুড়িচং",
    "ব্রাহ্মণপাড়া",
    "চৌদ্দগ্রাম",
    "লাকসাম",
    "মনোহরগঞ্জ",
    "নাঙ্গলকোট",
    "বরুড়া",
    "চান্দিনা",
    "দাউদকান্দি",
    "তিতাস",
    "মেঘনা",
    "হোমনা",
    "মুরাদনগর",
    "দেবিদ্বার",
    "লালমাই",
  ],
  ব্রাহ্মণবাড়িয়া: [
    "ব্রাহ্মণবাড়িয়া সদর",
    "সরাইল",
    "আশুগঞ্জ",
    "নাসিরনগর",
    "কসবা",
    "আখাউড়া",
    "নবীনগর",
    "বাঞ্ছারামপুর",
    "বিজয়নগর",
  ],
  চাঁদপুর: [
    "চাঁদপুর সদর",
    "মতলব উত্তর",
    "মতলব দক্ষিণ",
    "হাজীগঞ্জ",
    "শাহরাস্তি",
    "কচুয়া",
    "ফরিদগঞ্জ",
    "হাইমচর",
  ],
  ফেনী: [
    "ফেনী সদর",
    "সোনাগাজী",
    "দাগনভূঞা",
    "ছাগলনাইয়া",
    "পরশুরাম",
    ],
  
  // --- চট্টগ্রাম বিভাগ ---
  চট্টগ্রাম: [
    "মীরসরাই",
    "সীতাকুণ্ড",
    "সন্দ্বীপ",
    "হাটহাজারী",
    "রাউজান",
    "রাঙ্গুনিয়া",
    "বোয়ালখালী",
    "পটিয়া",
    "চন্দনাইশ",
    "সাতকানিয়া",
    "লোহাগাড়া",
    "বাঁশখালী",
    "আনোয়ারা",
    "কর্ণফুলী",
    "কোতোয়ালী",
    "পাঁচলাইশ",
    "চান্দগাঁও",
    "বায়েজিদ বোস্তামী",
    "খুলশী",
    "ডবলমুরিং",
    "হালিশহর",
    "পাহাড়তলী",
    "আকবরশাহ",
    "বন্দর",
    "পতেঙ্গা",
    "ইপিজেড",
    "বাকলিয়া",
    "চকবাজার",
    "সদরঘাট",
    "কর্ণফুলী মেট্রো",
  ],
  কক্সবাজার: [
    "কক্সবাজার সদর",
    "রামু",
    "উখিয়া",
    "টেকনাফ",
    "চকরিয়া",
    "পেকুয়া",
    "মহেশখালী",
    "কুতুবদিয়া",
    "ঈদগাঁও",
  ],
  কুমিল্লা: [
    "কুমিল্লা আদর্শ সদর",
    "কুমিল্লা সদর দক্ষিণ",
    "বুড়িচং",
    "ব্রাহ্মণপাড়া",
    "চৌদ্দগ্রাম",
    "নাঙ্গলকোট",
    "মনোহরগঞ্জ",
    "বরুড়া",
    "চান্দিনা",
    "দেবীদ্বার",
    "মুরাদনগর",
    "তিতাস",
    "মেঘনা",
    "দাউদকান্দি",
    "হোমনা",
    "লাকসাম",
    "লালমাই",
  ],
  ব্রাহ্মণবাড়িয়া: [
    "ব্রাহ্মণবাড়িয়া সদর",
    "সরাইল",
    "আশুগঞ্জ",
    "নাসিরনগর",
    "কসবা",
    "আখাউড়া",
    "নবীনগর",
    "বাঞ্ছারামপুর",
    "বিজয়নগর",
  ],
  চাঁদপুর: [
    "চাঁদপুর সদর",
    "মতলব উত্তর",
    "মতলব দক্ষিণ",
    "হাজীগঞ্জ",
    "শাহরাস্তি",
    "কচুয়া",
    "ফরিদগঞ্জ",
    "হাইমচর",
  ],
  ফেনী: [
    "ফেনী সদর",
    "সোনাগাজী",
    "দাগনভূঞা",
    "ছাগলনাইয়া",
    "পরশুরাম",
    "ফুলগাজী",
  ],
  লক্ষ্মীপুর: [
    "লক্ষ্মীপুর সদর",
    "রায়পুর",
    "রামগঞ্জ",
    "রামগতি",
    "কমলনগর",
  ],
  নোয়াখালী: [
    "নোয়াখালী সদর",
    "বেগমগঞ্জ",
    "চাটখিল",
    "সোনাইমুড়ী",
    "সেনবাগ",
    "কোম্পানীগঞ্জ",
    "কবিরহাট",
    "সুবর্ণচর",
    "হাতিয়া",
  ],
  রাঙ্গামাটি: [
    "রাঙ্গামাটি সদর",
    "বাঘাইছড়ি",
    "লংগদু",
    "কাপ্তাই",
    "জুরাছড়ি",
    "বরকল",
    "নানিয়ারচর",
    "রাজস্থলী",
    "বিলাইছড়ি",
    "কাউখালী",
  ],
  খাগড়াছড়ি: [
    "খাগড়াছড়ি সদর",
    "দীঘিনালা",
    "পানছড়ি",
    "মহালছড়ি",
    "লক্ষ্মীছড়ি",
    "মানিকছড়ি",
    "রামগড়",
    "মাটিরাঙ্গা",
    "গুইমারা",
  ],
  বান্দরবান: [
    "বান্দরবান সদর",
    "রোয়াংছড়ি",
    "থানচি",
    "রুমা",
    "লামা",
    "আলীকদম",
    "নাইক্ষ্যংছড়ি",
  ],

   // --- রাজশাহী বিভাগ ---
  রাজশাহী: [
    "পবা",
    "দুর্গাপুর",
    "মোহনপুর",
    "চারঘাট",
    "পুঠিয়া",
    "বাঘা",
    "গোদাগাড়ী",
    "তানোর",
    "বাগমারা",
    "বোয়ালিয়া",
    "রাজপাড়া",
    "মতিহার",
    "শাহমখদুম",
    "চন্দ্রিমা",
    "কাশিয়াডাঙ্গা",
    "কর্ণহার",
    "দামকুড়া",
    "বেলপুকুর",
    "বিমানবন্দর",
    "কাটাখালী",
    "পবা মেট্রো",
  ],
  নাটোর: [
    "নাটোর সদর",
    "সিংড়া",
    "বড়াইগ্রাম",
    "বাগাতিপাড়া",
    "লালপুর",
    "গুরুদাসপুর",
    "নলডাঙ্গা",
  ],
  নওগাঁ: [
    "নওগাঁ সদর",
    "আত্রাই",
    "ধামইরহাট",
    "বদলগাছী",
    "পত্নীতলা",
    "মহাদেবপুর",
    "মান্দা",
    "নিয়ামতপুর",
    "পোরশা",
    "সাপাহার",
    "রাণীনগর",
  ],
  চাঁপাইনবাবগঞ্জ: [
    "চাঁপাইনবাবগঞ্জ সদর",
    "শিবগঞ্জ",
    "গোমস্তাপুর",
    "নাচোল",
    "ভোলাহাট",
  ],
  বগুড়া: [
    "বগুড়া সদর",
    "গাবতলী",
    "সারিয়াকান্দি",
    "আদমদীঘি",
    "দুপচাঁচিয়া",
    "কাহালু",
    "শিবগঞ্জ",
    "নন্দীগ্রাম",
    "শাজাহানপুর",
    "ধুনট",
    "শেরপুর",
    "সোনাতলা",
  ],
  জয়পুরহাট: ["জয়পুরহাট সদর", "আক্কেলপুর", "কালাই", "ক্ষেতলাল", "পাঁচবিবি"],
  পাবনা: [
    "পাবনা সদর",
    "সাঁথিয়া",
    "বেড়া",
    "সুজানগর",
    "আটঘরিয়া",
    "ভাঙ্গুড়া",
    "ফরিদপুর",
    "চাটমোহর",
    "ঈশ্বরদী",
  ],
  সিরাজগঞ্জ: [
    "সিরাজগঞ্জ সদর",
    "কাজীপুর",
    "রায়গঞ্জ",
    "তাড়াশ",
    "উল্লাপাড়া",
    "শাহজাদপুর",
    "বেলকুচি",
    "চৌহালী",
    "কামারখন্দ",
  ],

    // --- খুলনা বিভাগ ---
  খুলনা: [
    "কয়রা",
    "ডুমুরিয়া",
    "তেরখাদা",
    "দাকোপ",
    "দিঘলিয়া",
    "পাইকগাছা",
    "ফুলতলা",
    "বটিয়াঘাটা",
    "রূপসা",
    "খুলনা সদর থানা",
    "সোনাডাঙ্গা থানা",
    "খালিশপুর থানা",
    "দৌলতপুর থানা",
    "খানজাহান আলী থানা",
    "লবণচরা থানা",
    "হরিণটানা থানা",
    "আড়ংঘাটা থানা",
  ],
  বাগেরহাট: [
    "বাগেরহাট সদর",
    "মোড়েলগঞ্জ",
    "শরণখোলা",
    "রামপাল",
    "মোংলা",
    "ফকিরহাট",
    "চিতলমারী",
    "মোল্লাহাট",
    "কচুয়া",
  ],
  সাতক্ষীরা: [
    "সাতক্ষীরা সদর",
    "কলারোয়া",
    "তালা",
    "আশাশুনি",
    "দেবহাটা",
    "কালীগঞ্জ",
    "শ্যামনগর",
  ],
  যশোর: [
    "যশোর সদর",
    "বাঘারপাড়া",
    "অভয়নগর",
    "মণিরামপুর",
    "কেশবপুর",
    "চৌগাছা",
    "ঝিকরগাছা",
    "শার্শা",
  ],
  ঝিনাইদহ: [
    "ঝিনাইদহ সদর",
    "মহেশপুর",
    "কালীগঞ্জ",
    "কোটচাঁদপুর",
    "শৈলকুপা",
    "হরিণাকুন্ডু",
  ],
  মাগুরা: ["মাগুরা সদর", "শ্রীপুর", "মাগুরা মোহাম্মদপুর", "শালিখা"],
  নড়াইল: ["নড়াইল সদর", "লোহাগড়া", "কালিয়া"],
  কুষ্টিয়া: [
    "কুষ্টিয়া সদর",
    "কুমারখালী",
    "খোকসা",
    "মিরপুর",
    "ভেড়ামারা",
    "দৌলতপুর",
  ],
  মেহেরপুর: ["মেহেরপুর সদর", "গাংনী", "মুজিবনগর"],
  চুয়াডাঙ্গা: ["চুয়াডাঙ্গা সদর", "আলমডাঙ্গা", "দামুড়হুদা", "জীবননগর"],

   // --- বরিশাল বিভাগ ---
  বরিশাল: [
    "বরিশাল সদর",
    "বাকেরগঞ্জ",
    "বাবুগঞ্জ",
    "উজিরপুর",
    "বানারীপাড়া",
    "গৌরনদী",
    "আগৈলঝাড়া",
    "মেহেন্দিগঞ্জ",
    "মুলাদী",
    "হিজলা",
    "কোতোয়ালী মডেল",
    "কাউনিয়া",
    "বন্দর",
    "বিমানবন্দর",
  ],
  ঝালকাঠি: ["ঝালকাঠি সদর", "নলছিটি", "রাজাপুর", "কাঁঠালিয়া"],
  পিরোজপুর: [
    "পিরোজপুর সদর",
    "নাজিরপুর",
    "নেছারাবাদ (স্বরূপকাঠি)",
    "কাউখালী",
    "ভাণ্ডারিয়া",
    "মঠবাড়িয়া",
    "ইন্দুরকানী",
  ],
  বরগুনা: [
    "বরগুনা সদর",
    "আমতলী",
    "তালতলী",
    "পাথরঘাটা",
    "বামনা",
    "বেতাগী",
  ],
  পটুয়াখালী: [
    "পটুয়াখালী সদর",
    "মির্জাগঞ্জ",
    "দুমকি",
    "বাউফল",
    "দশমিনা",
    "গলাচিপা",
    "রাঙ্গাবালী",
    "কলাপাড়া",
  ],
  ভোলা: [
    "ভোলা সদর",
    "দৌলতখান",
    "বোরহানউদ্দিন",
    "তজুমদ্দিন",
    "লালমোহন",
    "চরফ্যাশন",
    "মনপুরা",
  ],

  // --- সিলেট বিভাগ ---
  সিলেট: [
    "সিলেট সদর",
    "দক্ষিণ সুরমা",
    "বিশ্বনাথ",
    "ওসমানীনগর",
    "বালাগঞ্জ",
    "ফেঞ্চুগঞ্জ",
    "গোলাপগঞ্জ",
    "বিয়ানীবাজার",
    "জকিগঞ্জ",
    "কানাইঘাট",
    "জৈন্তাপুর",
    "গোয়াইনঘাট",
    "কোম্পানীগঞ্জ",
    "কোতোয়ালী মডেল",
    "জালালাবাদ",
    "বিমানবন্দর",
    "শাহপরান (রহ.)",
    "দক্ষিণ সুরমা মেট্রো",
    "মোগলাবাজার",
  ],
  মৌলভীবাজার: [
    "মৌলভীবাজার সদর",
    "রাজনগর",
    "কুলাউড়া",
    "জুড়ী",
    "বড়লেখা",
    "কমলগঞ্জ",
    "শ্রীমঙ্গল",
  ],
  হবিগঞ্জ: [
    "হবিগঞ্জ সদর",
    "নবীগঞ্জ",
    "বাহুবল",
    "চুনারুঘাট",
    "মাধবপুর",
    "লাখাই",
    "বানিয়াচং",
    "আজমিরীগঞ্জ",
    "শায়েস্তাগঞ্জ",
  ],
  সুনামগঞ্জ: [
    "সুনামগঞ্জ সদর",
    "বিশ্বম্ভরপুর",
    "তাহিরপুর",
    "ধর্মপাশা",
    "মধ্যনগর",
    "জামালগঞ্জ",
    "শান্তিগঞ্জ",
    "দিরাই",
    "শাল্লা",
    "জগন্নাথপুর",
    "ছাতক",
    "দোয়ারাবাজার",
  ],
  
  // --- রংপুর বিভাগ ---
  রংপুর: [
    "রংপুর সদর",
    "গঙ্গাচড়া",
    "তারাগঞ্জ",
    "বদরগঞ্জ",
    "মিঠাপুকুর",
    "পীরগঞ্জ",
    "পীরগাছা",
    "কাউনিয়া",
    "কোতোয়ালী মেট্রো",
    "পরশুরাম",
    "তাজহাট",
    "মাহিগঞ্জ",
    "হারাগাছ",
    "হাজীরহাট",
  ],
  দিনাজপুর: [
    "দিনাজপুর সদর",
    "বিরল",
    "বোচাগঞ্জ",
    "কাহারোল",
    "বীরগঞ্জ",
    "খানসামা",
    "চিরিরবন্দর",
    "পার্বতীপুর",
    "ফুলবাড়ী",
    "বিরামপুর",
    "নবাবগঞ্জ",
    "হাকিমপুর",
    "ঘোড়াঘাট",
  ],
  ঠাকুরগাঁও: [
    "ঠাকুরগাঁও সদর",
    "বালিয়াডাঙ্গী",
    "রাণীশংকৈল",
    "হরিপুর",
    "পীরগঞ্জ",
  ],
  পঞ্চগড়: ["পঞ্চগড় সদর", "তেঁতুলিয়া", "আটোয়ারী", "বোদা", "দেবীগঞ্জ"],
  নীলফামারী: [
    "নীলফামারী সদর",
    "ডোমার",
    "ডিমলা",
    "জলঢাকা",
    "কিশোরগঞ্জ",
    "সৈয়দপুর",
  ],
  লালমনিরহাট: [
    "লালমনিরহাট সদর",
    "আদিতমারী",
    "কালীগঞ্জ",
    "হাতীবান্ধা",
    "পাটগ্রাম",
  ],
  কুড়িগ্রাম: [
    "কুড়িগ্রাম সদর",
    "রাজারহাট",
    "ভূরুঙ্গামারী",
    "ফুলবাড়ী",
    "নাগেশ্বরী",
    "উলিপুর",
    "চিলমারী",
    "রৌমারী",
    "চর রাজিবপুর",
  ],
  গাইবান্ধা: [
    "গাইবান্ধা সদর",
    "সাদুল্লাপুর",
    "পলাশবাড়ী",
    "গোবিন্দগঞ্জ",
    "সাঘাটা",
    "ফুলছড়ি",
    "সুন্দরগঞ্জ",
  ],

   // --- ময়মনসিংহ বিভাগ ---
  ময়মনসিংহ: [
    "ময়মনসিংহ সদর",
    "ত্রিশাল",
    "ভালুকা",
    "গফরগাঁও",
    "নান্দাইল",
    "ঈশ্বরগঞ্জ",
    "গৌরীপুর",
    "তারাকান্দা",
    "ফুলপুর",
    "হালুয়াঘাট",
    "ধোবাউড়া",
    "মুক্তাগাছা",
    "ফুলবাড়ীয়া",
  ],
  জামালপুর: [
    "জামালপুর সদর",
    "মেলান্দহ",
    "ইসলামপুর",
    "দেওয়ানগঞ্জ",
    "বকশীগঞ্জ",
    "মাদারগঞ্জ",
    "সরিষাবাড়ী",
  ],
  শেরপুর: ["শেরপুর সদর", "নকলা", "নালিতাবাড়ী", "ঝিনাইগাতী", "শ্রীবরদী"],
  নেত্রকোণা: [
    "নেত্রকোণা সদর",
    "বারহাট্টা",
    "কলমাকান্দা",
    "দুর্গাপুর",
    "পূর্বধলা",
    "কেন্দুয়া",
    "আটপাড়া",
    "মদন",
    "মোহনগঞ্জ",
    "খালিয়াজুরী",
  ],
};

// ==========================================
// ৮. ওয়ার্ড নম্বর তালিকা (১ থেকে ৯ ও পৌরসভা/সিটি ওয়ার্ড)
// ==========================================
const WARD_LIST = [
  "ওয়ার্ড নং - ০১",
  "ওয়ার্ড নং - ০২",
  "ওয়ার্ড নং - ০৩",
  "ওয়ার্ড নং - ০৪",
  "ওয়ার্ড নং - ০৫",
  "ওয়ার্ড নং - ০৬",
  "ওয়ার্ড নং - ০৭",
  "ওয়ার্ড নং - ০৮",
  "ওয়ার্ড নং - ০৯",
  "পৌরসভা / সিটি ওয়ার্ড",
];
     // ==========================================
// ৯. মেয়াদ ও স্ট্যাটাস হিসাব করার হেল্পার ফাংশন
// ==========================================
const DAY_MS = 24 * 60 * 60 * 1000;

function getProviderStatusInfo(user) {
  // মালিক / মহাজনদের জন্য কোনো মেয়াদ বা ফি নেই
  if (user.accountType === "owner") {
    return {
      code: "free_owner",
      badgeText: "ফ্রি অ্যাকাউন্ট",
      connectionText: "কানেক্ট",
      isConnected: true,
      sortPriority: 5,
    };
  }

  // ব্লকড ইউজার
  if (user.isBlocked) {
    return {
      code: "blocked",
      badgeText: "ব্লকড",
      connectionText: "ডিসকানেক্ট",
      isConnected: false,
      sortPriority: 6,
    };
  }

  const now = Date.now();
  const hasActivePaidWindow =
    user.isApproved && user.paidUntil && Number(user.paidUntil) > now;

  // ১. সেন্ড মানি করার পর এডমিনের অ্যাপ্রুভাল অপেক্ষমাণ (সবার আগে থাকবে!)
  if (user.paymentStatus === "pending_approval") {
    return {
      code: "pending_approval",
      badgeText: "অ্যাপ্রুভাল",
      connectionText: "ডিসকানেক্ট",
      isConnected: false,
      sortPriority: 1,
      daysRemaining: user.paidUntil
        ? Math.max(0, Math.ceil((Number(user.paidUntil) - now) / DAY_MS))
        : 0,
    };
  }

  // ২. টাকা পরিশোধিত ও ৯০ দিনের মেয়াদ সক্রিয় (কানেক্ট)
  if (hasActivePaidWindow) {
    const daysRemaining = Math.max(
      1,
      Math.ceil((Number(user.paidUntil) - now) / DAY_MS)
    );
    return {
      code: "active_paid",
      badgeText: `সক্রিয় (${daysRemaining} দিন বাকি)`,
      connectionText: "কানেক্ট",
      isConnected: true,
      sortPriority: 2,
      daysRemaining,
    };
  }

  // ৩. আগে পেমেন্ট করেছিল কিন্তু ৯০ দিনের মেয়াদ শেষ হয়ে গেছে
  if (user.paidUntil && Number(user.paidUntil) <= now) {
    return {
      code: "expired",
      badgeText: "আগামী তিন মাস বা ৯০ দিনের জন্য টাকা পরিশোধ করুন ৫০ টাকা",
      connectionText: "ডিসকানেক্ট",
      isConnected: false,
      sortPriority: 3,
      daysRemaining: 0,
    };
  }

  // ৪. এখনো টাকা পাঠায়নি এমন নতুন প্রোভাইডার
  return {
    code: "new_unpaid",
    badgeText: "নতুন",
    connectionText: "ডিসকানেক্ট",
    isConnected: false,
    sortPriority: 4,
    daysRemaining: 0,
  };
}
function getExpiryReminderForToday(user) {
  if (!user || user.accountType === "owner" || user.isBlocked || !user.isApproved || !user.paidUntil) {
    return null;
  }
  const diffMs = Number(user.paidUntil) - Date.now();
  if (diffMs <= 0) return null;

  const daysLeft = Math.ceil(diffMs / DAY_MS);
  if (daysLeft < 1 || daysLeft > 3) return null;

  const todayKey = new Date().toISOString().slice(0, 10);
  const storageKey = `nirmanExpiryNotice_${user.id}_${daysLeft}_${todayKey}`;

  const message =
    daysLeft === 3
      ? "সতর্কবার্তা: আপনার কানেকশনের মেয়াদ আর মাত্র ৩ দিন বাকি আছে। ৩ দিন পর কানেকশন বন্ধ হয়ে যাবে।"
      : daysLeft === 2
      ? "জরুরি সতর্কবার্তা: আপনার কানেকশনের মেয়াদ আর মাত্র ২ দিন বাকি আছে। ২ দিন পর কানেকশন বন্ধ হয়ে যাবে।"
      : "চূড়ান্ত সতর্কবার্তা: আপনার কানেকশনের মেয়াদ আর মাত্র ১ দিন বাকি আছে! আজই পেমেন্ট না করলে কাল কানেকশন বন্ধ হয়ে যাবে।";

  return { daysLeft, storageKey, message };
}

// ==========================================
// ১০. ডিফল্ট ডেমো ডেটা (প্রথমবার ওপেন হলে)
// ========================================== 
const INITIAL_USERS = [];
const INITIAL_JOBS = [];
const SPONSORED_SHOPS = [
  {
    id: "sp-1",
    badge: "স্পনসর্ড প্রতিষ্ঠান",
    shopName: "রেজা ইঞ্জিনিয়ারিং ওয়ার্কশপ",
    category: "MS,GI,SS ও মেটাল যে কোন কাজ",
    offerText: "সব ইঞ্জিনিয়ারিং সলিউশন এক জায়গায় • নির্ভরযোগ্য সেবা",
    area: "মোহাম্মদ নগর",
    phone: "01944121530",
    bgClass: "from-emerald-800 via-teal-800 to-slate-900",
  },
  {
    id: "sp-2",
    badge: "ফিচার্ড দোকান",
    shopName: "ভাই ভাই হার্ডওয়্যার অ্যান্ড স্যানিটারি",
    category: "রড, সিমেন্ট, পাইপ ও ফিটিংস",
    offerText: "নির্মাণ সামগ্রীর পাইকারি ও খুচরা বিক্রেতা",
    area: "আপনার এলাকার নাম",
    phone: "01XXXXXXXXX",
    bgClass: "from-amber-800 via-orange-800 to-slate-900",
  },
  {
    id: "sp-ad-slot",
    badge: "বিজ্ঞাপন স্লট খালি আছে",
    shopName: "এখানে আপনার দোকানের ব্যানার দিন",
    category: "হার্ডওয়্যার • ওয়ার্কশপ • ডেকোরেশন • স্যানিটারি",
    offerText: "স্বল্প খরচে ৩০ দিনের জন্য আপনার দোকানকে সবার সামনে রাখুন",
    area: "যোগাযোগ করুন এডমিনের সাথে",
    phone: "01XXXXXXXXX",
    bgClass: "from-indigo-800 via-purple-800 to-slate-900",
  },
];

// ==========================================
// ১১. মূল অ্যাপ কম্পোনেন্ট ও স্টেটসমূহ
// ==========================================
export default function App() {
  const [users, setUsers] = useState(() => {
    try {
      const saved = localStorage.getItem("nirman_zone_users_v1");
      return saved ? JSON.parse(saved) : INITIAL_USERS;
    } catch {
      return INITIAL_USERS;
    }
  });
  // প্রোফাইল ছবি আপলোডের স্টেট ও ফাংশন (Cloudinary)
  const [photoURL, setPhotoURL] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handleProfilePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingPhoto(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", "nirman_zone");

    try {
      const res = await fetch(
        "https://api.cloudinary.com/v1_1/sjrhlypr/image/upload",
        {
          method: "POST",
          body: formData,
        }
      );
      const data = await res.json();
      if (data.secure_url) {
        setPhotoURL(data.secure_url);
      } else {
        alert("ছবি আপলোড করা যায়নি, আবার চেষ্টা করুন।");
      }
    } catch (err) {
      console.error("Upload Error:", err);
      alert("নেটওয়ার্ক সমস্যা হয়েছে, আবার চেষ্টা করুন।");
    } finally {
      setUploadingPhoto(false);
    }
  };
  const [jobs, setJobs] = useState(() => {
    try {
      const saved = localStorage.getItem("nirman_zone_jobs_v1");
      return saved ? JSON.parse(saved) : INITIAL_JOBS;
    } catch {
      return INITIAL_JOBS;
    }
  });
  const [adminPinFromDb, setAdminPinFromDb] = useState("");
  const [policyModal, setPolicyModal] = useState(null);
  
  useEffect(() => {
    const loadFromFirestore = async () => {
      try {
        const adminSnap = await getDoc(doc(db, "config", "admin"));
        if (adminSnap.exists()) {
          setAdminPinFromDb(String(adminSnap.data().pin || ""));
        }

        const usersSnap = await getDocs(collection(db, "users"));
        if (!usersSnap.empty) {
          setUsers(usersSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }

        const jobsSnap = await getDocs(collection(db, "jobs"));
        if (!jobsSnap.empty) {
          setJobs(jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch (e) {
        console.error("Firestore load error:", e);
      }
    };
    loadFromFirestore();
  }, []);
  
  const [currentUserId, setCurrentUserId] = useState(() => {
    try {
      return localStorage.getItem("nirman_zone_current_user_v1") || "";
    } catch {
      return "";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("nirman_zone_users_v1", JSON.stringify(users));
    } catch {}
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem("nirman_zone_jobs_v1", JSON.stringify(jobs));
    } catch {}
  }, [jobs]);

  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem("nirman_zone_current_user_v1", currentUserId);
      } else {
        localStorage.removeItem("nirman_zone_current_user_v1");
      }
    } catch {}
  }, [currentUserId]);

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId]
  );

  // নেভিগেশন ট্যাব: home | mistri | jobs | shops | providers | account | admin
  const [activeTab, setActiveTab] = useState("home");
  const [toastMsg, setToastMsg] = useState("");

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? "" : prev));
    }, 3200);
  };
  useEffect(() => {
  const reminder = getExpiryReminderForToday(currentUser);
  if (!reminder) return;
  try {
    if (localStorage.getItem(reminder.storageKey)) return;
    localStorage.setItem(reminder.storageKey, "1");
  } catch {}
  showToast(reminder.message);
  if (typeof window !== "undefined" && "Notification" in window) {
    if (Notification.permission === "granted") {
      try {
        new Notification("নির্মাণ-জোন সতর্কবার্তা", { body: reminder.message });
      } catch {}
    } else if (Notification.permission === "default") {
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") {
          try {
            new Notification("নির্মাণ-জোন সতর্কবার্তা", { body: reminder.message });
          } catch {}
        }
      }).catch(() => {});
    }
  }
}, [currentUser]);
  
    // ==========================================
  // ১২. তালিকা ফিল্টার ও এডমিন সর্টিং লজিক
  // ==========================================
  const [filterDivision, setFilterDivision] = useState("");
  const [filterDistrict, setFilterDistrict] = useState("");
  const [filterUpazila, setFilterUpazila] = useState("");
  const [filterSubCategory, setFilterSubCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showRules, setShowRules] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [calcTab, setCalcTab] = useState("brick");
  const [colType, setColType] = useState("column");
const [colLen, setColLen] = useState("10");
const [colWidth, setColWidth] = useState("12");
const [colDepth, setColDepth] = useState("12");
const [colQty, setColQty] = useState("1");
  const [calcLen, setCalcLen] = useState("");
  const [calcHeight, setCalcHeight] = useState("");
  const [calcThick, setCalcThick] = useState("5");  
    const [showIronCalc, setShowIronCalc] = useState(false);
    const [ironType, setIronType] = useState("sheet");
  const [ironLen, setIronLen] = useState("");
  const [ironWidth, setIronWidth] = useState("");
  const [ironThick, setIronThick] = useState("");
    const [showTilesCalc, setShowTilesCalc] = useState(false);
  const [tileSize, setTileSize] = useState("24x24");
  const [tileLen, setTileLen] = useState("");
  const [tileWidth, setTileWidth] = useState("");
    const [showPaintCalc, setShowPaintCalc] = useState(false);
  const [paintType, setPaintType] = useState("plastic");
  const [paintArea, setPaintArea] = useState("");
  const [paintCoat, setPaintCoat] = useState("2");
    const [showElecCalc, setShowElecCalc] = useState(false);
  const [elecTab, setElecTab] = useState("ac");
  const [acLen, setAcLen] = useState("");
  const [acWidth, setAcWidth] = useState("");
  const [ipsLights, setIpsLights] = useState("");
  const [ipsFans, setIpsFans] = useState("");
  const [ipsTvs, setIpsTvs] = useState("");
    const [showThaiCalc, setShowThaiCalc] = useState(false);
  const [thaiType, setThaiType] = useState("window");
  const [thaiWidth, setThaiWidth] = useState("");
  const [thaiHeight, setThaiHeight] = useState("");
  const [thaiQty, setThaiQty] = useState("1");
  const [thaiRate, setThaiRate] = useState("");
    const [showEarthCalc, setShowEarthCalc] = useState(false);
  const [earthType, setEarthType] = useState("sand");
  const [earthLen, setEarthLen] = useState("");
  const [earthWidth, setEarthWidth] = useState("");
  const [earthDepth, setEarthDepth] = useState("");
  const [earthRate, setEarthRate] = useState("");
    const [showLandCalc, setShowLandCalc] = useState(false);
  const [landTab, setLandTab] = useState("diag"); // "diag" = কর্ণ/৯০° কোণ, "area" = জমির মাপ
  const [diagLen, setDiagLen] = useState("");
  const [diagWidth, setDiagWidth] = useState("");
  const [landNorth, setLandNorth] = useState("");
  const [landSouth, setLandSouth] = useState("");
  const [landEast, setLandEast] = useState("");
  const [landWest, setLandWest] = useState("");
    const [showUnitCalc, setShowUnitCalc] = useState(false);
  const [unitType, setUnitType] = useState("shotok");
  const [unitVal, setUnitVal] = useState("");
    const [showExpenseCalc, setShowExpenseCalc] = useState(false);
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expenses, setExpenses] = useState(() => {
    try { return JSON.parse(localStorage.getItem("nz_expenses") || "[]"); } catch { return []; }
  });
    const [showAttendCalc, setShowAttendCalc] = useState(false);
  const [attName, setAttName] = useState("");
  const [attStatus, setAttStatus] = useState("পূর্ণ হাজিরা");
  const [attPay, setAttPay] = useState("");
  const [attendances, setAttendances] = useState(() => {
    try { return JSON.parse(localStorage.getItem("nz_attendances") || "[]"); } catch { return []; }
  });
    const [showCheckCalc, setShowCheckCalc] = useState(false);
  const [checkedItems, setCheckedItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem("nz_checklist") || "[]"); } catch { return []; }
  });
const [showBudgetCalc, setShowBudgetCalc] = useState(false);
const [budgetTotal, setBudgetTotal] = useState("2000000");
const [budgetLevel, setBudgetLevel] = useState("standard");
const [showWoodCalc, setShowWoodCalc] = useState(false);
const [woodType, setWoodType] = useState("plank");
const [woodLen, setWoodLen] = useState("");
const [woodWidth, setWoodWidth] = useState("");
const [woodThick, setWoodThick] = useState("");
const [woodQty, setWoodQty] = useState("1");
const [woodRate, setWoodRate] = useState("");
  const resetLocationFilters = () => {
    setFilterDivision("");
    setFilterDistrict("");
    setFilterUpazila("");
    setFilterSubCategory("");
    setSearchQuery("");
  };

  // মিস্ত্রি তালিকা (শুধু কানেক্ট ও সক্রিয় মিস্ত্রিরা)
  const activeMistris = useMemo(() => {
    return users.filter((u) => {
      if (u.accountType !== "provider" || u.providerCategory !== "mistri")
        return false;
      const st = getProviderStatusInfo(u);
      if (!st.isConnected) return false;
      if (filterDivision && u.division !== filterDivision) return false;
      if (filterDistrict && u.district !== filterDistrict) return false;
      if (filterUpazila && u.upazila !== filterUpazila) return false;
      if (filterSubCategory && u.profession !== filterSubCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text =
          `${u.name} ${u.profession} ${u.district} ${u.upazila} ${u.unionName} ${u.villageOrMoholla}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [
    users,
    filterDivision,
    filterDistrict,
    filterUpazila,
    filterSubCategory,
    searchQuery,
  ]);

  // নির্মাণ সামগ্রী দোকান তালিকা (শুধু কানেক্ট ও সক্রিয় দোকানদাররা)
  const activeShops = useMemo(() => {
    return users.filter((u) => {
      if (u.accountType !== "provider" || u.providerCategory !== "shop")
        return false;
      const st = getProviderStatusInfo(u);
      if (!st.isConnected) return false;
      if (filterDivision && u.division !== filterDivision) return false;
      if (filterDistrict && u.district !== filterDistrict) return false;
      if (filterUpazila && u.upazila !== filterUpazila) return false;
      if (
        filterSubCategory &&
        !(u.shopCategories || []).includes(filterSubCategory)
      )
        return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text =
          `${u.shopName} ${u.name} ${(u.shopCategories || []).join(" ")} ${u.district} ${u.upazila}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [
    users,
    filterDivision,
    filterDistrict,
    filterUpazila,
    filterSubCategory,
    searchQuery,
  ]);

  // অন্যান্য সার্ভিস প্রোভাইডার (মিস্ত্রি ও দোকান বাদে বাকি প্রোভাইডাররা)
  const activeOtherProviders = useMemo(() => {
    return users.filter((u) => {
      if (
        u.accountType !== "provider" ||
        u.providerCategory !== "other_provider"
      )
        return false;
      const st = getProviderStatusInfo(u);
      if (!st.isConnected) return false;
      if (filterDivision && u.division !== filterDivision) return false;
      if (filterDistrict && u.district !== filterDistrict) return false;
      if (filterUpazila && u.upazila !== filterUpazila) return false;
      if (filterSubCategory && u.profession !== filterSubCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text =
          `${u.name} ${u.profession} ${u.district} ${u.upazila}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [
    users,
    filterDivision,
    filterDistrict,
    filterUpazila,
    filterSubCategory,
    searchQuery,
  ]);

  // কাজের পোস্ট তালিকা
  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (filterDivision && j.division !== filterDivision) return false;
      if (filterDistrict && j.district !== filterDistrict) return false;
      if (filterUpazila && j.upazila !== filterUpazila) return false;
      if (filterSubCategory && j.category !== filterSubCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text =
          `${j.title} ${j.category} ${j.ownerName} ${j.district} ${j.upazila}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [
    jobs,
    filterDivision,
    filterDistrict,
    filterUpazila,
    filterSubCategory,
    searchQuery,
  ]);

  // এডমিন প্যানেলের জন্য সর্টেড সার্ভিস প্রোভাইডার তালিকা:
  // ১. অ্যাপ্রুভাল (সবার আগে) -> ২. পেমেন্টকৃত সক্রিয় -> ৩. ৯০ দিন মেয়াদ শেষ -> ৪. নতুন -> ৫. ব্লকড
  const sortedProvidersForAdmin = useMemo(() => {
    return users
      .filter((u) => u.accountType === "provider")
      .map((u) => ({ user: u, status: getProviderStatusInfo(u) }))
      .sort((a, b) => {
        if (a.status.sortPriority !== b.status.sortPriority) {
          return a.status.sortPriority - b.status.sortPriority;
        }
        return (b.user.createdAt || 0) - (a.user.createdAt || 0);
      });
  }, [users]);

  // মালিক/মহাজনদের তালিকা (এডমিনের দেখার জন্য)
  const ownerUsersList = useMemo(() => {
    return users.filter((u) => u.accountType === "owner");
  }, [users]);
const [showLogoPopup, setShowLogoPopup] = useState(false);
  // ==========================================
  // ১৩. মূল রেন্ডার শুরু: হেডার ও হোম পেজ
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-24 font-sans">
      {/* টোস্ট নোটিফিকেশন */}
      {toastMsg && (
<div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-blue-700 text-white px-4 py-2.5 rounded-full shadow-xl text-xs font-bold border border-blue-400">
          {toastMsg}
        </div>
      )}
      {/* লোগো পপআপ */}
      {showLogoPopup && (
        <div
          onClick={() => setShowLogoPopup(false)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-md w-full bg-white rounded-2xl p-2 shadow-2xl"
          >
            <button
              onClick={() => setShowLogoPopup(false)}
              className="absolute -top-3 -right-3 bg-red-600 text-white w-8 h-8 rounded-full font-bold shadow-lg"
            >
              ✕
            </button>
            <img
              src="/info-logo.jpg"
              alt="Info Logo"
              className="w-full h-auto rounded-xl"
            />
          </div>
        </div>
      )}

      {/* টপ হেডার */}
      <header className="bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 text-white shadow-lg sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div
            onClick={() => {
              resetLocationFilters();
              setActiveTab("home");
            }}
            className="cursor-pointer"
          >
            <h1 className="text-xl font-black tracking-tight flex items-center gap-2">
                            <img
                src="/logo.jpg"
                alt="Logo"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLogoPopup(true);
                }}
                className="w-9 h-9 rounded-lg object-cover border-2 border-amber-400 shadow cursor-pointer"
              />

              {APP_CONFIG.appName}
            </h1>
            <p className="text-[11px] text-emerald-100 mt-0.5">
              {APP_CONFIG.tagline}
            </p>
          </div>

          <button
            onClick={() => setActiveTab("account")}
            className="bg-white/15 hover:bg-white/25 border border-white/30 px-3 py-1.5 rounded-xl text-xs font-bold transition"
          >
            {currentUser ? `👤 ${currentUser.name.split(" ")[0]}` : "লগইন / অ্যাকাউন্ট"}
          </button>
        </div>
            </header>

      {/* মূল কন্টেন্ট এরিয়া */}
      <main className="max-w-3xl mx-auto px-3.5 pt-4 space-y-5">
        {activeTab === "home" && (
          <div className="space-y-5">
            {/* হিরো ব্যানার */}
            <div className="bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-900 rounded-3xl p-5 shadow-xl border border-emerald-700/40">
              <h2 className="text-2xl font-black leading-snug text-yellow-400">
                ঘরে বসেই খুঁজুন বিশ্বস্ত মিস্ত্রি, কাজের পোস্ট ও নির্মাণ সামগ্রীর দোকান
              </h2>
            </div>
          {/* স্পনসর্ড ও ফিচার্ড প্রতিষ্ঠান ব্যানার */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-extrabold text-slate-800">
                ⭐ স্পনসর্ড ও বিশ্বস্ত প্রতিষ্ঠান
              </h3>
              <span className="text-[11px] font-bold text-emerald-700">
                ডানে স্ক্রল করুন →
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-1 snap-x">
              {SPONSORED_SHOPS.map((sp) => (
                <div
                  key={sp.id}
                  className={`min-w-[270px] sm:min-w-[300px] snap-start bg-gradient-to-br ${sp.bgClass} text-white rounded-2xl p-3.5 shadow-sm flex flex-col justify-between space-y-2.5`}
                >
                  <div className="space-y-1">
                    <span className="inline-block bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                      {sp.badge}
                    </span>
                    <h4 className="text-sm font-black leading-snug pt-0.5">
                      {sp.shopName}
                    </h4>
                    <p className="text-[11px] text-emerald-200 font-semibold">
                      {sp.category}
                    </p>
                    <p className="text-[11px] text-slate-200 leading-relaxed">
                      {sp.offerText}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/15">
                    <span className="text-[11px] text-slate-200">
                      📍 {sp.area}
                    </span>
                    <a
                      href={`tel:${sp.phone}`}
                      className="bg-white text-slate-900 text-[11px] font-black px-2.5 py-1 rounded-xl shadow-sm"
                    >
                      📞 কল করুন
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

            {/* হোম পেজের ৫টি প্রধান অপশন কার্ড */}
            <div>
              <h3 className="text-sm font-extrabold text-slate-800 mb-2.5 px-1">
                প্রয়োজনীয় সেবা নির্বাচন করুন
              </h3>
              <div className="relative grid grid-cols-2 sm:grid-cols-3 gap-3">
                {/* ১. মিস্ত্রি */}
                            <button
              onClick={() => {
                resetLocationFilters();
                setActiveTab("mistri");
              }}
              className="bg-gradient-to-br from-emerald-50 to-teal-100 hover:from-emerald-100 hover:to-teal-200 border border-emerald-300 rounded-2xl p-3 text-left shadow-sm transition"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center text-lg shadow-sm">
                👷
              </div>
              <p className="font-black text-emerald-950 text-xs mt-2 leading-tight">মিস্ত্রি</p>
              <p className="text-[10px] font-semibold text-emerald-700 mt-0.5 leading-tight">
                দক্ষ মিস্ত্রি ({activeMistris.length})
              </p>
            </button>

                {/* ২. কাজের পোস্ট */}
                                        <button
              onClick={() => {
                resetLocationFilters();
                setActiveTab("jobs");
              }}
              className="bg-gradient-to-br from-amber-50 to-orange-100 hover:from-amber-100 hover:to-orange-200 border border-amber-300 rounded-2xl p-3 text-right shadow-sm transition flex flex-col items-end"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center text-lg shadow-sm">
                📋
              </div>
              <p className="font-black text-amber-950 text-xs mt-2 leading-tight">কাজের পোস্ট</p>
              <p className="text-[10px] font-semibold text-amber-800 mt-0.5 leading-tight">
                কাজ ({jobs.length} টি)
              </p>
            </button>

                {/* ৩. দোকান */}
                            <button
              onClick={() => {
                resetLocationFilters();
                setActiveTab("shops");
              }}
              className="bg-gradient-to-br from-sky-50 to-cyan-100 hover:from-sky-100 hover:to-cyan-200 border border-sky-300 rounded-2xl p-3 text-left shadow-sm transition"
            >
              <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center text-lg shadow-sm">
                🏪
              </div>
              <p className="font-black text-sky-950 text-xs mt-2 leading-tight">দোকান</p>
              <p className="text-[10px] font-semibold text-sky-700 mt-0.5 leading-tight">
                বিক্রেতা ({activeShops.length})
              </p>
            </button>

                {/* ৪. অন্যান্য সার্ভিস প্রোভাইডার */}
                                        <button
              onClick={() => {
                resetLocationFilters();
                setActiveTab("providers");
              }}
              className="bg-gradient-to-br from-purple-50 to-fuchsia-100 hover:from-purple-100 hover:to-fuchsia-200 border border-purple-300 rounded-2xl p-3 text-right shadow-sm transition flex flex-col items-end"
            >
              <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center text-lg shadow-sm">
                🛠️
              </div>
              <p className="font-black text-purple-950 text-xs mt-2 leading-tight">অন্যান্য সার্ভিস প্রোভাইডার</p>
              <p className="text-[10px] font-semibold text-purple-700 mt-0.5 leading-tight">
                অন্যান্য ({activeOtherProviders.length})
              </p>
            </button>

                            {/* ৫. একাউন্ট (মাঝখানে হাইলাইটেড বাটন) */}
            <button
              type="button"
              onClick={() => setActiveTab("account")}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-rose-600 via-pink-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white shadow-xl ring-4 ring-white border-2 border-rose-200 transition active:scale-95"
            >
              <span className="text-xl leading-none">👤</span>
              <span className="text-xs font-black mt-1 tracking-tight">
                একাউন্ট
              </span>
              <span className="text-[9px] font-semibold text-rose-100 leading-tight mt-0.5">
                প্রোফাইল ও পেমেন্ট
              </span>
            </button>

              </div>
            </div>

                  {/* রুলস / নিয়মাবলী */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2">
        <button
          type="button"
          onClick={() => setShowRules((prev) => !prev)}
          className="w-full text-sm font-bold text-emerald-900 flex items-center justify-between gap-1.5 text-left"
        >
          <span>নির্মাণ-জোন ব্যবহারের নিয়মাবলী (দেখতে ক্লিক করুন)</span>
          <span className="text-xs text-slate-500">{showRules ? "▲" : "▼"}</span>
        </button>

        {showRules && (
          <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed pt-1">
            {APP_RULES.map((rule, idx) => (
              <li key={idx} className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                {rule}
              </li>
            ))}
          </ul>
        )}
      </div>
                  {/* ক্যালকুলেটরসমূহ (৩×২ সুন্দর কার্ড গ্রিড) */}
      <div className="pt-2 pb-1">
        <div className="mb-2.5 px-1">
          <h3 className="font-black text-slate-800 text-base">ক্যালকুলেটরসমূহ</h3>
          <p className="text-xs text-slate-500">প্রয়োজনীয় ক্যালকুলেটর নির্বাচন করুন</p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {/* ১. নির্মাণ সামগ্রী */}
          <button
            type="button"
            onClick={() => setShowCalc((prev) => !prev)}
            className={`rounded-2xl p-2.5 text-center border transition-all flex flex-col items-center justify-center gap-1.5 shadow-sm ${
              showCalc
                ? "bg-emerald-100 border-emerald-500 ring-2 ring-emerald-200"
                : "bg-emerald-50/80 border-emerald-200"
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-emerald-500/15 flex items-center justify-center text-2xl">
              🧱
            </div>
            <span className="font-black text-emerald-900 text-[11px] leading-tight">
              নির্মাণ সামগ্রী
            </span>
            <span className="text-[9px] text-emerald-700 leading-tight">
              ইট, সিমেন্ট, বালু
            </span>
          </button>

          {/* ২. ইঞ্জিনিয়ারিং ওয়ার্কশপ */}
          <button
            type="button"
            onClick={() => setShowIronCalc((prev) => !prev)}
            className={`rounded-2xl p-2.5 text-center border transition-all flex flex-col items-center justify-center gap-1.5 shadow-sm ${
              showIronCalc
                ? "bg-amber-100 border-amber-500 ring-2 ring-amber-200"
                : "bg-amber-50/80 border-amber-200"
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-amber-500/15 flex items-center justify-center text-2xl">
              🛠️
            </div>
            <span className="font-black text-amber-900 text-[11px] leading-tight">
              ইঞ্জিনিয়ারিং ওয়ার্কশপ
            </span>
            <span className="text-[9px] text-amber-700 leading-tight">
              লোহা, শিট, এঙ্গেল
            </span>
          </button>

          {/* ৩. টাইলস মিস্ত্রি */}
          <button
            type="button"
            onClick={() => setShowTilesCalc((prev) => !prev)}
            className={`rounded-2xl p-2.5 text-center border transition-all flex flex-col items-center justify-center gap-1.5 shadow-sm ${
              showTilesCalc
                ? "bg-sky-100 border-sky-500 ring-2 ring-sky-200"
                : "bg-sky-50/80 border-sky-200"
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-sky-500/15 flex items-center justify-center text-2xl">
              <svg viewBox="0 0 64 64" className="w-8 h-8" fill="none">
  <rect x="8" y="8" width="22" height="22" rx="3" fill="#06b6d4" stroke="#0e7490" strokeWidth="2" />
  <rect x="34" y="8" width="22" height="22" rx="3" fill="#e0f2fe" stroke="#0e7490" strokeWidth="2" />
  <rect x="8" y="34" width="22" height="22" rx="3" fill="#e0f2fe" stroke="#0e7490" strokeWidth="2" />
  <rect x="34" y="34" width="22" height="22" rx="3" fill="#06b6d4" stroke="#0e7490" strokeWidth="2" />
  <path d="M12 12 L26 26" stroke="#ffffff" strokeWidth="2" opacity="0.6" strokeLinecap="round" />
  <path d="M38 38 L52 52" stroke="#ffffff" strokeWidth="2" opacity="0.6" strokeLinecap="round" />
</svg>
            </div>
            <span className="font-black text-sky-900 text-[11px] leading-tight">
              টাইলস মিস্ত্রি
            </span>
            <span className="text-[9px] text-sky-700 leading-tight">
              ফ্লোর ও ওয়াল টাইলস
            </span>
          </button>

          {/* ৪. রং মিস্ত্রি */}
          <button
            type="button"
            onClick={() => setShowPaintCalc((prev) => !prev)}
            className={`rounded-2xl p-2.5 text-center border transition-all flex flex-col items-center justify-center gap-1.5 shadow-sm ${
              showPaintCalc
                ? "bg-purple-100 border-purple-500 ring-2 ring-purple-200"
                : "bg-purple-50/80 border-purple-200"
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-purple-500/15 flex items-center justify-center text-2xl">
              🎨
            </div>
            <span className="font-black text-purple-900 text-[11px] leading-tight">
              রং মিস্ত্রি
            </span>
            <span className="text-[9px] text-purple-700 leading-tight">
              প্রাইমার, পুটি, পেইন্ট
            </span>
          </button>

          {/* ৫. ইলেকট্রিক ও এসি */}
          <button
            type="button"
            onClick={() => setShowElecCalc((prev) => !prev)}
            className={`rounded-2xl p-2.5 text-center border transition-all flex flex-col items-center justify-center gap-1.5 shadow-sm ${
              showElecCalc
                ? "bg-cyan-100 border-cyan-500 ring-2 ring-cyan-200"
                : "bg-cyan-50/80 border-cyan-200"
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-cyan-500/15 flex items-center justify-center text-2xl">
              <svg viewBox="0 0 64 64" className="w-8 h-8" fill="none">
  <rect x="12" y="10" width="40" height="34" rx="6" fill="#f8fafc" stroke="#0ea5e9" strokeWidth="3" />
  <circle cx="24" cy="24" r="3.5" fill="#0f172a" />
  <circle cx="40" cy="24" r="3.5" fill="#0f172a" />
  <rect x="29" y="31" width="6" height="8" rx="2" fill="#0f172a" />
  <path d="M32 44 C32 54, 48 50, 48 60" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
  <path d="M24 44 C24 52, 14 50, 14 60" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" />
</svg>
            </div>
            <span className="font-black text-cyan-900 text-[11px] leading-tight">
              ইলেকট্রিক ও এসি
            </span>
            <span className="text-[9px] text-cyan-700 leading-tight">
              এসি টন ও আইপিএস
            </span>
          </button>

          {/* ৬. থাই গ্লাস ও অ্যালুমিনিয়াম */}
          <button
            type="button"
            onClick={() => setShowThaiCalc((prev) => !prev)}
            className={`rounded-2xl p-2.5 text-center border transition-all flex flex-col items-center justify-center gap-1.5 shadow-sm ${
              showThaiCalc
                ? "bg-orange-100 border-orange-500 ring-2 ring-orange-200"
                : "bg-orange-50/80 border-orange-200"
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-orange-500/15 flex items-center justify-center text-2xl">
              <svg viewBox="0 0 64 64" className="w-8 h-8" fill="none">
  <rect x="8" y="10" width="48" height="44" rx="4" fill="#ea580c" stroke="#9a3412" strokeWidth="3" />
  <rect x="13" y="15" width="17" height="34" rx="1.5" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.5" />
  <rect x="34" y="15" width="17" height="34" rx="1.5" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
  <path d="M16 20 L25 32 M18 28 L27 40" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
  <path d="M37 20 L46 32" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
  <rect x="30" y="29" width="2" height="6" rx="1" fill="#7c2d12" />
</svg>
            </div>
            <span className="font-black text-orange-900 text-[11px] leading-tight">
              থাই অ্যালুমিনিয়াম
            </span>
            <span className="text-[9px] text-orange-700 leading-tight">
              জানালা ও পার্টিশন
            </span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 mt-2.5">
  {/* ৮. কাঠ ও দরজা (CFT) */}
  <button
    type="button"
    onClick={() => setShowWoodCalc((prev) => !prev)}
    className={`rounded-2xl p-3 border shadow-sm flex items-center gap-2 text-left active:scale-95 transition-all ${
      showWoodCalc
        ? "bg-amber-100 border-amber-500"
        : "bg-amber-50/80 border-amber-200"
    }`}
  >
    <div className="w-9 h-9 rounded-full bg-amber-200/70 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#92400e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="3" width="14" height="18" rx="1" fill="#fde68a" />
        <line x1="12" y1="3" x2="12" y2="21" />
        <circle cx="14.5" cy="12" r="1" fill="#92400e" />
      </svg>
    </div>
    <div className="min-w-0">
      <span className="block font-black text-amber-900 text-xs leading-tight">
        কাঠ ও দরজা
      </span>
      <span className="block text-[9px] text-amber-800/80 mt-0.5 truncate">
        CFT ও দাম হিসাব
      </span>
    </div>
  </button>

  {/* ৭. মাটি কাটা ও বালি ভরাট */}
  <button
    type="button"
    onClick={() => setShowEarthCalc((prev) => !prev)}
    className={`rounded-2xl p-3 border shadow-sm flex items-center gap-2 text-left active:scale-95 transition-all ${
      showEarthCalc
        ? "bg-amber-100 border-amber-500"
        : "bg-amber-50/80 border-amber-200"
    }`}
  >
    <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 64 64" className="w-6 h-6">
        <path d="M8 46 L26 22 L42 46 Z" fill="#b45309" />
        <path d="M26 46 L42 26 L56 46 Z" fill="#f59e0b" />
        <path d="M26 22 L34 46 L26 46 Z" fill="#d97706" />
        <path d="M42 26 L49 46 L42 46 Z" fill="#fbbf24" />
        <rect x="4" y="46" width="56" height="5" rx="2" fill="#78350f" />
      </svg>
    </div>
    <div className="min-w-0">
      <span className="block font-black text-amber-900 text-xs leading-tight">
        মাটি ও বালি ভরাট
      </span>
      <span className="block text-[9px] text-amber-800/80 mt-0.5 truncate">
        CFT ও ট্রাক হিসাব
      </span>
    </div>
  </button>
</div>
      </div>
{/* মেটেরিয়াল ক্যালকুলেটর */}
      <div>
        {showCalc && (
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-slate-800 text-sm">নির্মাণ সামগ্রী (ইট, বালু, সিমেন্ট)</h3>
  <button
    type="button"
    onClick={() => setShowCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>
          <div className="flex gap-2">
            <button
          type="button"
          onClick={() => setCalcTab("brick")}
          className={`flex-1 py-1.5 rounded-xl font-bold ${
            calcTab === "brick"
              ? "bg-emerald-600 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          ইটের দেয়াল
        </button>
        <button
          type="button"
          onClick={() => setCalcTab("plaster")}
          className={`flex-1 py-1.5 rounded-xl font-bold ${
            calcTab === "plaster"
              ? "bg-emerald-600 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          প্লাস্টার
        </button>
        <button
          type="button"
          onClick={() => setCalcTab("slab")}
          className={`flex-1 py-1.5 rounded-xl font-bold ${
            calcTab === "slab"
              ? "bg-emerald-600 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          ছাদ/ঢালাই
        </button>
            <button
  type="button"
  onClick={() => setCalcTab("column")}
  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
    calcTab === "column"
      ? "bg-emerald-600 text-white"
      : "bg-slate-100 text-slate-600"
  }`}
>
  কলাম/বিম
</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-bold text-slate-600 mb-1">দৈর্ঘ্য (ফুট)</label>
          <input
            type="number"
            value={calcLen}
            onChange={(e) => setCalcLen(e.target.value)}
            placeholder="যেমন: 10"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-600 mb-1">
            {calcTab === "slab" ? "প্রস্থ (ফুট)" : "উচ্চতা (ফুট)"}
          </label>
          <input
            type="number"
            value={calcHeight}
            onChange={(e) => setCalcHeight(e.target.value)}
            placeholder="যেমন: 10"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>
{calcTab === "column" && (
  <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-200 mt-2">
    <div>
      <label className="block font-bold text-xs text-slate-700 mb-1">কাজের ধরন বেছে নিন</label>
      <select
        value={colType}
        onChange={(e) => setColType(e.target.value)}
        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
      >
        <option value="column">কলাম / পিলার (গড়ে ৫ কেজি রড/সিএফটি)</option>
        <option value="beam">বিম / লিন্টেল (গড়ে ৪ কেজি রড/সিএফটি)</option>
      </select>
    </div>

    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="block font-bold text-xs text-slate-700 mb-1">দৈর্ঘ্য / উচ্চতা (ফুট)</label>
        <input
          type="number"
          value={colLen}
          onChange={(e) => setColLen(e.target.value)}
          placeholder="যেমন: 10"
          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        />
      </div>
      <div>
        <label className="block font-bold text-xs text-slate-700 mb-1">সংখ্যা (কয়টি)</label>
        <input
          type="number"
          value={colQty}
          onChange={(e) => setColQty(e.target.value)}
          placeholder="যেমন: 1"
          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        />
      </div>
      <div>
        <label className="block font-bold text-xs text-slate-700 mb-1">প্রস্থ (ইঞ্চি)</label>
        <input
          type="number"
          value={colWidth}
          onChange={(e) => setColWidth(e.target.value)}
          placeholder="যেমন: 12"
          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        />
      </div>
      <div>
        <label className="block font-bold text-xs text-slate-700 mb-1">পুরুত্ব / গভীরতা (ইঞ্চি)</label>
        <input
          type="number"
          value={colDepth}
          onChange={(e) => setColDepth(e.target.value)}
          placeholder="যেমন: 12"
          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        />
      </div>
    </div>
  </div>
)}

      {calcTab === "brick" && (
        <div>
          <label className="block font-bold text-slate-600 mb-1">দেয়ালের পুরুত্ব</label>
          <select
            value={calcThick}
            onChange={(e) => setCalcThick(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-500"
          >
            <option value="5">৫ ইঞ্চি দেয়াল</option>
            <option value="10">১০ ইঞ্চি দেয়াল</option>
          </select>
        </div>
      )}

      {calcTab === "slab" && (
        <div>
          <label className="block font-bold text-slate-600 mb-1">ঢালাইয়ের পুরুত্ব (ইঞ্চি)</label>
          <input
            type="number"
            value={calcThick}
            onChange={(e) => setCalcThick(e.target.value)}
            placeholder="যেমন: 5"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
          />
        </div>
      )}

      {Number(calcLen) > 0 && Number(calcHeight) > 0 && (() => {
        const area = Number(calcLen) * Number(calcHeight);
        if (calcTab === "brick") {
          const isTen = Number(calcThick) === 10;
          const bricks = Math.ceil(area * (isTen ? 10 : 5));
           const sand = Math.ceil((bricks / 1000) * 40);
const cementPrivate = Math.ceil(sand / 7); // মাঠ পর্যায় (৭ ফিট বালিতে ১ বস্তা)
const cementGovt = Math.ceil(sand / 10);   // সরকারি কাজ (১০ ফিট বালিতে ১ বস্তা)
return (
  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
    <p className="font-black text-emerald-900">আনুমানিক হিসাব ({area} বর্গফুট):</p>
    <p className="text-emerald-800">• ইট: <b>{bricks} টি</b></p>
    <p className="text-emerald-800">• বালু: <b>{sand} সিএফটি (CFT)</b></p>
    <p className="text-emerald-800">• সিমেন্ট (বাড়ির/মাঠ পর্যায়ের কাজ): <b>{cementPrivate} বস্তা</b></p>
    <p className="text-emerald-800">• সিমেন্ট (সরকারি কাজ): <b>{cementGovt} বস্তা</b></p>
  </div>
          );
        }
        if (calcTab === "plaster") {
          const sand = Math.ceil(area * 0.22);
const cementPrivate = Math.ceil(sand / 6); // মাঠ পর্যায় (৬ ফিট বালিতে ১ বস্তা)
const cementGovt = Math.ceil(sand / 10);   // সরকারি কাজ (১০ ফিট বালিতে ১ বস্তা)
return (
  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
    <p className="font-black text-emerald-900">আনুমানিক হিসাব ({area} বর্গফুট):</p>
    <p className="text-emerald-800">• বালু: <b>{sand} সিএফটি (CFT)</b></p>
    <p className="text-emerald-800">• সিমেন্ট (বাড়ির/মাঠ পর্যায়ের কাজ): <b>{cementPrivate} বস্তা</b></p>
    <p className="text-emerald-800">• সিমেন্ট (সরকারি কাজ): <b>{cementGovt} বস্তা</b></p>
  </div>
);
        }
          if (calcTab === "column") {
  const cft = Number(colLen) * (Number(colWidth) / 12) * (Number(colDepth) / 12) * Number(colQty);
  const cement = Math.ceil(cft * 0.22); // ১:১.৫:৩ অনুপাত (মজবুত ঢালাই)
  const sand = Math.ceil(cft * 0.42);
  const stone = Math.ceil(cft * 0.84);
  const rodRate = colType === "column" ? 5 : 4; // গড়ে কলামে ৫ কেজি, বিমে ৪ কেজি রড প্রতি সিএফটিতে
  const rodKg = Math.ceil(cft * rodRate);
  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
      <p className="font-black text-emerald-900">
        আনুমানিক হিসাব ({colQty}টি {colType === "column" ? "কলাম" : "বিম"}, {cft.toFixed(1)} সিএফটি):
      </p>
      <p className="text-emerald-800">• সিমেন্ট (১:১.৫:৩): <b>{cement} বস্তা</b></p>
      <p className="text-emerald-800">• বালু: <b>{sand} সিএফটি (CFT)</b></p>
      <p className="text-emerald-800">• পাথর/খোয়া: <b>{stone} সিএফটি (CFT)</b></p>
      <p className="text-emerald-800">• আনুমানিক রড: <b>{rodKg} কেজি</b></p>
    </div>
  );
}
        const thickFt = (Number(calcThick) || 5) / 12;
        const cft = area * thickFt;
        const cement = Math.ceil(cft * 0.22);
        const sand = Math.ceil(cft * 0.45);
        const stone = Math.ceil(cft * 0.9);
        const rodKg = Math.ceil(cft * 2.5);
        return (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
            <p className="font-black text-emerald-900">আনুমানিক হিসাব ({area} বর্গফুট):</p>
            <p className="text-emerald-800">• সিমেন্ট: <b>{cement} বস্তা</b></p>
            <p className="text-emerald-800">• বালু: <b>{sand} সিএফটি (CFT)</b></p>
<p className="text-xs text-emerald-700 ml-3">(সিলেট স্যান্ড ৬০%: {Math.ceil(sand * 0.6)} CFT + লোকাল বালি ৪০%: {Math.floor(sand * 0.4)} CFT)</p>
            <p className="text-emerald-800">• খোয়া/পাথর: <b>{stone} সিএফটি (CFT)</b></p>
            <p className="text-emerald-800">• রড (আনুমানিক): <b>{rodKg} কেজি</b></p>
          </div>
        );
      })()}
      <p className="text-[10px] text-slate-500">
        * এটি আনুমানিক হিসাব। কাজের ধরন ও মিক্সিং অনুপাত অনুযায়ী পরিমাণ কিছুটা কম-বেশি হতে পারে।
      </p>
    </div>
  )}
</div>
                  {/* ইঞ্জিনিয়ারিং ওয়ার্কশপের ক্যালকুলেটর (আলাদা বক্স) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mt-3">
        {showIronCalc && (
          <div className="px-4 pb-4 pt-1 space-y-2.5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-slate-800 text-sm">ইঞ্জিনিয়ারিং ওয়ার্কশপ</h3>
  <button
    type="button"
    onClick={() => setShowIronCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">
                লোহার ধরন নির্বাচন করুন
              </label>
                            <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: "sheet", label: "MS শিট" },
                  { id: "gi_sheet", label: "জিআই শিট" },
                  { id: "flat", label: "ফ্ল্যাট বার" },
                  { id: "square", label: "স্কয়ার বার" },
                  { id: "round", label: "গোল রড" },
                  { id: "angle", label: "MS এঙ্গেল" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setIronType(item.id);
                      if (item.id === "gi_sheet") {
                        setIronThick("1.25");
                      } else {
                        setIronThick("");
                      }
                    }}
                    className={`py-2 px-1 rounded-xl font-bold text-[11px] transition-colors ${
                      ironType === item.id
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  দৈর্ঘ্য (ফুট)
                </label>
                <input
                  type="number"
                  value={ironLen}
                  onChange={(e) => setIronLen(e.target.value)}
                  placeholder="যেমন: 20"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              {(ironType === "sheet" ||
                ironType === "gi_sheet" ||
                ironType === "flat" ||
                ironType === "angle") && (
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    {ironType === "sheet" || ironType === "gi_sheet"
                      ? "প্রস্থ (ফুট)"
                      : ironType === "flat"
                      ? "চওড়া (ইঞ্চি)"
                      : "সাইজ (ইঞ্চি)"}
                  </label>
                  <input
                    type="number"
                    value={ironWidth}
                    onChange={(e) => setIronWidth(e.target.value)}
                    placeholder={
                      ironType === "sheet" || ironType === "gi_sheet"
                        ? "যেমন: 4"
                        : "যেমন: 2"
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              {(ironType === "square" || ironType === "round") && (
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    সাইজ (মিলিমিটার)
                  </label>
                  <input
                    type="number"
                    value={ironThick}
                    onChange={(e) => setIronThick(e.target.value)}
                    placeholder="যেমন: 10 বা 12"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}
            </div>

            {ironType === "gi_sheet" && (
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  জিআই শিটের গেজ (Gauge)
                </label>
                <select
                  value={ironThick}
                  onChange={(e) => setIronThick(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="2.00">14 Gauge (~2.00 মিমি)</option>
                  <option value="1.60">16 Gauge (~1.60 মিমি)</option>
                  <option value="1.25">18 Gauge (~1.25 মিমি)</option>
                  <option value="0.90">20 Gauge (~0.90 মিমি)</option>
                  <option value="0.70">22 Gauge (~0.70 মিমি)</option>
                  <option value="0.55">24 Gauge (~0.55 মিমি)</option>
                  <option value="0.45">26 Gauge (~0.45 মিমি)</option>
                  <option value="0.35">28 Gauge (~0.35 মিমি)</option>
                  <option value="0.30">30 Gauge (~0.30 মিমি)</option>
                </select>
              </div>
            )}

            {(ironType === "sheet" ||
              ironType === "flat" ||
              ironType === "angle") && (
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  পুরুত্ব (মিলিমিটার)
                </label>
                <input
                  type="number"
                  value={ironThick}
                  onChange={(e) => setIronThick(e.target.value)}
                  placeholder="যেমন: 5"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}

            {(() => {
              const L = Number(ironLen) || 0;
              const W = Number(ironWidth) || 0;
              const T = Number(ironThick) || 0;
              let weight = 0;

              if (ironType === "sheet" && L > 0 && W > 0 && T > 0) {
                weight = L * W * T * 0.729;
              } else if (ironType === "gi_sheet" && L > 0 && W > 0 && T > 0) {
                weight = L * W * T * 0.735;
              } else if (ironType === "flat" && L > 0 && W > 0 && T > 0) {
                weight = L * W * T * 0.0608;
              } else if (ironType === "square" && L > 0 && T > 0) {
                weight = T * T * L * 0.00239;
              } else if (ironType === "round" && L > 0 && T > 0) {
                weight = ((T * T) / 533) * L;
              } else if (ironType === "angle" && L > 0 && W > 0 && T > 0) {
                const wMm = W * 25.4;
                weight = (2 * wMm - T) * T * 0.00239 * L;
              }

              if (weight <= 0) return null;
              return (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                  <p className="font-black text-emerald-900">আনুমানিক ওজন:</p>
                  <p className="text-lg font-black text-emerald-700">
                    {weight.toFixed(2)} কেজি
                  </p>
                </div>
              );
            })()}
          </div>
        )}
                  {/* টাইলস মিস্ত্রির ক্যালকুলেটর (আলাদা বক্স) */}
        {showTilesCalc && (
            <div className="bg-white rounded-2xl shadow-sm p-4 mt-2 space-y-2">
              <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-slate-800 text-sm">টাইলস মিস্ত্রি (ফ্লোর ও ওয়াল)</h3>
  <button
    type="button"
    onClick={() => setShowTilesCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">
                টাইলসের সাইজ নির্বাচন করুন (ইঞ্চি)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: "12x12", label: "১২×১২" },
                  { id: "16x16", label: "১৬×১৬" },
                  { id: "24x24", label: "২৪×২৪" },
                  { id: "10x16", label: "১০×১৬" },
                  { id: "12x24", label: "১২×২৪" },
                  { id: "32x32", label: "৩২×৩২" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTileSize(item.id)}
                    className={`py-2 px-1 rounded-xl font-bold text-[11px] transition-colors ${
                      tileSize === item.id
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.label} ইঞ্চি
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  দৈর্ঘ্য (ফুট)
                </label>
                <input
                  type="number"
                  value={tileLen}
                  onChange={(e) => setTileLen(e.target.value)}
                  placeholder="যেমন: 12"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  প্রস্থ / উচ্চতা (ফুট)
                </label>
                <input
                  type="number"
                  value={tileWidth}
                  onChange={(e) => setTileWidth(e.target.value)}
                  placeholder="যেমন: 10"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {(() => {
              const L = Number(tileLen) || 0;
              const W = Number(tileWidth) || 0;
              if (L <= 0 || W <= 0) return null;

              const areaSqFt = L * W;
              const totalSqFtWithWaste = areaSqFt * 1.05; // ৫% ওয়েস্টেজসহ

              const sizeMap = {
                "12x12": 1.0,
                "16x16": 1.778,
                "24x24": 4.0,
                "10x16": 1.111,
                "12x24": 2.0,
                "32x32": 7.111,
              };
              const oneTileSqFt = sizeMap[tileSize] || 1;
              const totalPieces = Math.ceil(totalSqFtWithWaste / oneTileSqFt);

              return (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                  <p className="font-black text-emerald-900">
                    আনুমানিক টাইলসের হিসাব (৫% অপচয়সহ):
                  </p>
                  <p className="text-emerald-800 text-xs font-bold">
                    • মোট ক্ষেত্রফল: {areaSqFt.toFixed(1)} বর্গফুট
                  </p>
                  <p className="text-emerald-800 text-xs font-bold">
                    • ৫% ওয়েস্টেজসহ: {totalSqFtWithWaste.toFixed(1)} বর্গফুট
                  </p>
                  <p className="text-lg font-black text-emerald-700 pt-1">
                    প্রয়োজন: ~{totalPieces} পিস টাইলস
                  </p>
                </div>
              );
            })()}
            <p className="text-[10px] text-slate-500">
              * এটি আনুমানিক হিসাব। কাটিং ও ডিজাইনের ধরন অনুযায়ী টাইলস কিছুটা কম-বেশি লাগতে পারে।
            </p>
          </div>
        )}
                  {/* রং মিস্ত্রির ক্যালকুলেটর (আলাদা বক্স) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mt-3">

        {showPaintCalc && (
          <div className="px-4 pb-4 pt-1 space-y-2.5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-slate-800 text-sm">রং মিস্ত্রি (প্রাইমার, পুটি, পেইন্ট)</h3>
  <button
    type="button"
    onClick={() => setShowPaintCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">
                রঙের ধরন নির্বাচন করুন
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: "plastic", label: "প্লাস্টিক পেইন্ট" },
                  { id: "distemper", label: "ডিস্টেম্পার" },
                  { id: "weather", label: "ওয়েদার কোট" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPaintType(item.id)}
                    className={`py-2 px-1 rounded-xl font-bold text-[11px] transition-colors ${
                      paintType === item.id
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  দেয়ালের মোট ক্ষেত্রফল (বর্গফুট)
                </label>
                <input
                  type="number"
                  value={paintArea}
                  onChange={(e) => setPaintArea(e.target.value)}
                  placeholder="যেমন: 500"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  কোট সংখ্যা
                </label>
                <div className="flex gap-1.5">
                  {["1", "2"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPaintCoat(c)}
                      className={`flex-1 py-2 rounded-xl font-bold text-xs transition-colors ${
                        paintCoat === c
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {c === "1" ? "১ কোট" : "২ কোট"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {(() => {
              const A = Number(paintArea) || 0;
              if (A <= 0) return null;

              const coatFactor = paintCoat === "2" ? 1 : 0.6;
              const primerL = A / 120; // সিলার/প্রাইমার (~১২০ বর্গফুট/লিটার)
              const puttyKg = A / 20; // পুটি (~২০ বর্গফুট/কেজি)
              const paintL =
                paintType === "distemper"
                  ? (A / 75) * coatFactor
                  : (A / 110) * coatFactor;

              return (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                  <p className="font-black text-emerald-900">
                    আনুমানিক রঙের হিসাব:
                  </p>
                  <p className="text-emerald-800 text-xs font-bold">
                    • প্রাইমার / সিলার: ~{primerL.toFixed(1)} লিটার
                  </p>
                  <p className="text-emerald-800 text-xs font-bold">
                    • ওয়াল পুটি: ~{puttyKg.toFixed(1)} কেজি
                  </p>
                  <p className="text-lg font-black text-emerald-700 pt-1">
                    {paintType === "plastic"
                      ? "প্লাস্টিক পেইন্ট"
                      : paintType === "distemper"
                      ? "ডিস্টেম্পার"
                      : "ওয়েদার কোট"}
                    : ~{paintL.toFixed(1)} লিটার
                  </p>
                </div>
              );
            })()}
            <p className="text-[10px] text-slate-500">
              * এটি আনুমানিক হিসাব। দেয়ালের অবস্থা ও রঙের ব্র্যান্ড অনুযায়ী পরিমাণ কম-বেশি হতে পারে।
            </p>
          </div>
        )}
                  {/* ইলেকট্রিক ও এসি ক্যালকুলেটর (আলাদা বক্স) */}        
        {showElecCalc && (
          <div className="bg-white rounded-2xl shadow-sm p-4 mt-2 space-y-2">
            <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-slate-800 text-sm">ইলেকট্রিক ও এসি</h3>
  <button
    type="button"
    onClick={() => setShowElecCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: "ac", label: "এসি টন হিসাব" },
                { id: "ips", label: "আইপিএস লোড" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setElecTab(item.id)}
                  className={`py-2 px-1 rounded-xl font-bold text-xs transition-colors ${
                    elecTab === item.id
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {elecTab === "ac" && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      রুমের দৈর্ঘ্য (ফুট)
                    </label>
                    <input
                      type="number"
                      value={acLen}
                      onChange={(e) => setAcLen(e.target.value)}
                      placeholder="যেমন: 12"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      রুমের প্রস্থ (ফুট)
                    </label>
                    <input
                      type="number"
                      value={acWidth}
                      onChange={(e) => setAcWidth(e.target.value)}
                      placeholder="যেমন: 10"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {(() => {
                  const L = Number(acLen) || 0;
                  const W = Number(acWidth) || 0;
                  if (L <= 0 || W <= 0) return null;

                  const area = L * W;
                  let acTon = "1.0 টন";
                  if (area > 120 && area <= 180) acTon = "1.5 টন";
                  else if (area > 180 && area <= 260) acTon = "2.0 টন";
                  else if (area > 260) acTon = "2.5 বা 3.0 টন";

                  return (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                      <p className="font-black text-emerald-900">
                        রুমের সাইজ: {area.toFixed(0)} বর্গফুট
                      </p>
                      <p className="text-lg font-black text-emerald-700 pt-1">
                        প্রস্তাবিত এসি: ~{acTon}
                      </p>
                    </div>
                  );
                })()}
              </>
            )}

            {elecTab === "ips" && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1 text-[11px]">
                      লাইট (সংখ্যা)
                    </label>
                    <input
                      type="number"
                      value={ipsLights}
                      onChange={(e) => setIpsLights(e.target.value)}
                      placeholder="যেমন: 4"
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1 text-[11px]">
                      ফ্যান (সংখ্যা)
                    </label>
                    <input
                      type="number"
                      value={ipsFans}
                      onChange={(e) => setIpsFans(e.target.value)}
                      placeholder="যেমন: 2"
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1 text-[11px]">
                      টিভি (সংখ্যা)
                    </label>
                    <input
                      type="number"
                      value={ipsTvs}
                      onChange={(e) => setIpsTvs(e.target.value)}
                      placeholder="যেমন: 1"
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {(() => {
                  const lights = Number(ipsLights) || 0;
                  const fans = Number(ipsFans) || 0;
                  const tvs = Number(ipsTvs) || 0;
                  if (lights <= 0 && fans <= 0 && tvs <= 0) return null;

                  // সাধারণ হিসাব: এলইডি লাইট ২০ ওয়াট, ফ্যান ৭৫ ওয়াট, টিভি ৮০ ওয়াট
                  const totalWatt = lights * 20 + fans * 75 + tvs * 80;
                  const approxVA = Math.ceil(totalWatt / 0.7 / 100) * 100;

                  return (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                      <p className="text-emerald-800 text-xs font-bold">
                        • মোট আনুমানিক লোড: ~{totalWatt} ওয়াট
                      </p>
                      <p className="text-lg font-black text-emerald-700 pt-1">
                        প্রয়োজনীয় আইপিএস: ~{approxVA} VA বা তার বেশি
                      </p>
                    </div>
                  );
                })()}
              </>
            )}

            <p className="text-[10px] text-slate-500">
              * এটি আনুমানিক হিসাব। টপ ফ্লোর, রোদ বা যন্ত্রের ওয়াট অনুযায়ী কিছুটা কম-বেশি হতে পারে।
            </p>
          </div>
        )}
                  {/* থাই গ্লাস ও অ্যালুমিনিয়াম ক্যালকুলেটর (আলাদা বক্স) */}

        {showThaiCalc && (
          <div className="bg-white rounded-2xl shadow-sm p-4 mt-2 space-y-2">
            <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-slate-800 text-sm">থাই গ্লাস ও অ্যালুমিনিয়াম</h3>
  <button
    type="button"
    onClick={() => setShowThaiCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">
                কাজের ধরন নির্বাচন করুন
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "window", label: "স্লাইডিং জানালা" },
                  { id: "door", label: "থাই দরজা / পার্টিশন" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setThaiType(item.id)}
                    className={`py-2 px-1 rounded-xl font-bold text-xs transition-colors ${
                      thaiType === item.id
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  প্রস্থ / চওড়া (ফুট)
                </label>
                <input
                  type="number"
                  value={thaiWidth}
                  onChange={(e) => setThaiWidth(e.target.value)}
                  placeholder="যেমন: 4"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  উচ্চতা (ফুট)
                </label>
                <input
                  type="number"
                  value={thaiHeight}
                  onChange={(e) => setThaiHeight(e.target.value)}
                  placeholder="যেমন: 4.5"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  জানালা/দরজার সংখ্যা (টি)
                </label>
                <input
                  type="number"
                  value={thaiQty}
                  onChange={(e) => setThaiQty(e.target.value)}
                  placeholder="যেমন: 1"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">
                  প্রতি বর্গফুট দর (টাকা)
                </label>
                <input
                  type="number"
                  value={thaiRate}
                  onChange={(e) => setThaiRate(e.target.value)}
                  placeholder="যেমন: 420"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {(() => {
              const W = Number(thaiWidth) || 0;
              const H = Number(thaiHeight) || 0;
              const qty = Number(thaiQty) || 1;
              const rate = Number(thaiRate) || 0;
              if (W <= 0 || H <= 0) return null;

              const singleSqFt = W * H;
              const totalSqFt = singleSqFt * qty;
              const totalCost = rate > 0 ? totalSqFt * rate : 0;

              return (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                  <p className="font-black text-emerald-900">
                    আনুমানিক থাই অ্যালুমিনিয়ামের হিসাব:
                  </p>
                  <p className="text-emerald-800 text-xs font-bold">
                    • ১টির ক্ষেত্রফল: {singleSqFt.toFixed(2)} বর্গফুট
                  </p>
                  <p className="text-emerald-800 text-xs font-bold">
                    • মোট ({qty} টি): {totalSqFt.toFixed(2)} বর্গফুট
                  </p>
                  {rate > 0 && (
                    <p className="text-lg font-black text-emerald-700 pt-1">
                      আনুমানিক খরচ: ~৳{Math.round(totalCost).toLocaleString()} টাকা
                    </p>
                  )}
                </div>
              );
            })()}
            <p className="text-[10px] text-slate-500">
              * এটি আনুমানিক হিসাব। গ্লাসের পুরুত্ব (৫ মিমি/৬ মিমি) ও অ্যালুমিনিয়ামের ব্র্যান্ড অনুযায়ী দর কম-বেশি হতে পারে।
            </p>
          </div>
        )}
        {/* কাঠ ও দরজা (CFT) ক্যালকুলেটর প্যানেল */}
{showWoodCalc && (
  <div className="mt-3 p-4 bg-white rounded-2xl border border-amber-200 shadow-sm space-y-3">
    <div className="flex items-center justify-between">
      <h3 className="font-bold text-amber-900 text-sm flex items-center gap-2">
        <span>🪵</span> কাঠের CFT ও দাম হিসাব
      </h3>
      <button
        type="button"
        onClick={() => setShowWoodCalc(false)}
        className="text-xs font-bold text-slate-400 hover:text-rose-500 px-2 py-1"
      >
        ✕
      </button>
    </div>

    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={() => setWoodType("plank")}
        className={`py-2 text-xs font-bold rounded-xl border ${
          woodType === "plank"
            ? "bg-amber-600 text-white border-amber-600"
            : "bg-slate-50 text-slate-600 border-slate-200"
        }`}
      >
        চেরাই কাঠ / তক্তা
      </button>
      <button
        type="button"
        onClick={() => setWoodType("round")}
        className={`py-2 text-xs font-bold rounded-xl border ${
          woodType === "round"
            ? "bg-amber-600 text-white border-amber-600"
            : "bg-slate-50 text-slate-600 border-slate-200"
        }`}
      >
        গোল কাঠ (গুড়ি)
      </button>
    </div>

    <div className="grid grid-cols-2 gap-2.5">
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          দৈর্ঘ্য (ফুট)
        </label>
        <input
          type="number"
          value={woodLen}
          onChange={(e) => setWoodLen(e.target.value)}
          placeholder="যেমন: 7"
          className="w-full p-2 text-sm border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          {woodType === "plank" ? "প্রস্থ / চওড়া (ইঞ্চি)" : "মাঝখানের বেড় (ইঞ্চি)"}
        </label>
        <input
          type="number"
          value={woodWidth}
          onChange={(e) => setWoodWidth(e.target.value)}
          placeholder={woodType === "plank" ? "যেমন: 4" : "যেমন: 36"}
          className="w-full p-2 text-sm border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      {woodType === "plank" && (
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            পুরুত্ব / থিকনেস (ইঞ্চি)
          </label>
          <input
            type="number"
            value={woodThick}
            onChange={(e) => setWoodThick(e.target.value)}
            placeholder="যেমন: 2.5"
            className="w-full p-2 text-sm border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      )}

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          পিস সংখ্যা
        </label>
        <input
          type="number"
          value={woodQty}
          onChange={(e) => setWoodQty(e.target.value)}
          placeholder="1"
          className="w-full p-2 text-sm border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      <div className={woodType === "plank" ? "col-span-2" : ""}>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          প্রতি CFT দাম (টাকা - ঐচ্ছিক)
        </label>
        <input
          type="number"
          value={woodRate}
          onChange={(e) => setWoodRate(e.target.value)}
          placeholder="যেমন: 1200"
          className="w-full p-2 text-sm border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>
    </div>

    {(() => {
      const L = Number(woodLen) || 0;
      const W = Number(woodWidth) || 0;
      const T = Number(woodThick) || 0;
      const Q = Number(woodQty) || 1;
      const R = Number(woodRate) || 0;

      const oneCft =
        woodType === "plank"
          ? (L * W * T) / 144
          : (W * W * L) / 2304;
      const totalCft = oneCft * Q;
      const totalPrice = totalCft * R;

      if (totalCft <= 0) return null;

      return (
        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-1.5 text-xs">
          <div className="flex justify-between font-bold text-amber-900">
            <span>মোট কাঠের পরিমাণ:</span>
            <span>{totalCft.toFixed(2)} CFT</span>
          </div>
          {Q > 1 && (
            <div className="flex justify-between text-amber-800">
              <span>প্রতি পিস:</span>
              <span>{oneCft.toFixed(2)} CFT</span>
            </div>
          )}
          {R > 0 && (
            <div className="flex justify-between font-bold text-emerald-700 pt-1 border-t border-amber-200">
              <span>আনুমানিক মোট দাম:</span>
              <span>{Math.round(totalPrice).toLocaleString("en-IN")} ৳</span>
            </div>
          )}
        </div>
      );
    })()}
  </div>
)}
                  {/* মাটি কাটা ও বালি ভরাট ক্যালকুলেটর (আলাদা বক্স) */}
        {showEarthCalc && (
          <div className="bg-white rounded-2xl shadow-sm p-4 mt-2 space-y-2">
            <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-amber-900 text-sm">মাটি কাটা ও বালি ভরাট</h3>
  <button
    type="button"
    onClick={() => setShowEarthCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">
                কাজের ধরন নির্বাচন করুন
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "sand", label: "বালি ভরাট" },
                  { id: "soil", label: "মাটি কাটা" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setEarthType(item.id)}
                    className={`py-2 px-1 rounded-xl font-bold text-xs transition-colors ${
                      earthType === item.id
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-bold text-slate-600 mb-1 text-[11px]">
                  দৈর্ঘ্য (ফুট)
                </label>
                <input
                  type="number"
                  value={earthLen}
                  onChange={(e) => setEarthLen(e.target.value)}
                  placeholder="যেমন: 30"
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1 text-[11px]">
                  প্রস্থ (ফুট)
                </label>
                <input
                  type="number"
                  value={earthWidth}
                  onChange={(e) => setEarthWidth(e.target.value)}
                  placeholder="যেমন: 20"
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1 text-[11px]">
                  {earthType === "sand" ? "উচ্চতা (ফুট)" : "গভীরতা (ফুট)"}
                </label>
                <input
                  type="number"
                  value={earthDepth}
                  onChange={(e) => setEarthDepth(e.target.value)}
                  placeholder="যেমন: 3"
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">
                {earthType === "sand"
                  ? "প্রতি সিএফটি বালুর দর (টাকা - ঐচ্ছিক)"
                  : "প্রতি সিএফটি মাটি কাটার দর (টাকা - ঐচ্ছিক)"}
              </label>
              <input
                type="number"
                value={earthRate}
                onChange={(e) => setEarthRate(e.target.value)}
                placeholder={earthType === "sand" ? "যেমন: 18" : "যেমন: 12"}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {(() => {
              const L = Number(earthLen) || 0;
              const W = Number(earthWidth) || 0;
              const D = Number(earthDepth) || 0;
              const rate = Number(earthRate) || 0;
              if (L <= 0 || W <= 0 || D <= 0) return null;

              const totalCft = L * W * D;
              const miniTruck = totalCft / 100; // ছোট ট্রাক (~১০০ সিএফটি)
              const bigTruck = totalCft / 500; // বড় ট্রাক (~৫০০ সিএফটি)
              const totalCost = rate > 0 ? totalCft * rate : 0;

              return (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-1">
                  <p className="font-black text-emerald-900">
                    আনুমানিক {earthType === "sand" ? "বালু ভরাটের" : "মাটি কাটার"} হিসাব:
                  </p>
                  <p className="text-lg font-black text-emerald-700">
                    মোট: {totalCft.toFixed(1)} সিএফটি (CFT)
                  </p>
                  <p className="text-emerald-800 text-xs font-bold">
                    • ছোট ট্রাক (১০০ সিএফটি): ~{miniTruck.toFixed(1)} ট্রাক
                  </p>
                  <p className="text-emerald-800 text-xs font-bold">
                    • বড় ট্রাক (৫০০ সিএফটি): ~{bigTruck.toFixed(1)} ট্রাক
                  </p>
                  {rate > 0 && (
                    <p className="text-emerald-900 font-black pt-1">
                      আনুমানিক খরচ: ~৳{Math.round(totalCost).toLocaleString()} টাকা
                    </p>
                  )}
                </div>
              );
            })()}
            <p className="text-[10px] text-slate-500">
              * এটি আনুমানিক হিসাব। মাটি/বালু কম্প্যাকশন (বসে যাওয়া) অনুযায়ী ১০%–১৫% বেশি লাগতে পারে।
            </p>
          </div>
        )}
        </div>
        </div>
            {/* অন্যান্য প্রয়োজনীয় টুলস */}
<div className="pt-2 space-y-2.5">
  <h3 className="text-sm font-black text-emerald-900 px-1">
    অন্যান্য প্রয়োজনীয় টুলস
  </h3>
  <div className="grid grid-cols-2 gap-2.5">
    {/* ১. জমি ও পিলার মাপ */}
    <button
      type="button"
      onClick={() => setShowLandCalc(!showLandCalc)}
      className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 border-t-4 border-t-blue-500 flex items-center gap-2 text-left"
    >
      <span className="text-lg">📐</span>
      <span className="text-xs font-bold text-slate-800">জমি ও পিলার মাপ</span>
    </button>
        {/* ২. একক রূপান্তর */}
    <button
      type="button"
      onClick={() => setShowUnitCalc(!showUnitCalc)}
      className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 border-t-4 border-t-orange-500 flex items-center gap-2 text-left"
    >
      <span className="text-lg">🔄</span>
      <span className="text-xs font-bold text-slate-800">একক রূপান্তর</span>
    </button>
        {/* ৩. খরচের খাতা */}
    <button
      type="button"
      onClick={() => setShowExpenseCalc(!showExpenseCalc)}
      className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 border-t-4 border-t-emerald-500 flex items-center gap-2 text-left"
    >
      <span className="text-lg">📒</span>
      <span className="text-xs font-bold text-slate-800">খরচের খাতা</span>
    </button>
        {/* ৪. মিস্ত্রির হাজিরা */}
    <button
      type="button"
      onClick={() => setShowAttendCalc(!showAttendCalc)}
      className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 border-t-4 border-t-purple-500 flex items-center gap-2 text-left"
    >
      <span className="text-lg">👷</span>
      <span className="text-xs font-bold text-slate-800">মিস্ত্রির হাজিরা</span>
    </button>
        {/* ৫. কাজের চেকলিস্ট ও গাইড */}
    <button
      type="button"
      onClick={() => setShowCheckCalc(!showCheckCalc)}
      className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 border-t-4 border-t-teal-500 flex items-center gap-2 text-left"
    >
      <span className="text-lg">✅</span>
      <span className="text-xs font-bold text-slate-800">কাজের চেকলিস্ট ও গাইড</span>
    </button>
{/* বাড়ির বাজেট প্ল্যানার বাটন */}
<button
  type="button"
  onClick={() => setShowBudgetCalc(!showBudgetCalc)}
  className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 border-t-4 border-t-emerald-500 flex items-center gap-2 text-left"
>
  <span className="text-lg">💰</span>
  <span className="text-xs font-bold text-slate-800">বাড়ির বাজেট প্ল্যানার</span>
</button>

{/* বাড়ির বাজেট প্ল্যানার প্যানেল */}
{showBudgetCalc && (
  <div className="col-span-2 mt-3 p-4 bg-white rounded-2xl border border-emerald-200 shadow-sm space-y-4">
    <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-emerald-700 text-sm flex items-center gap-1">
    <span>💰</span> বাড়ির বাজেট প্ল্যানার
  </h3>
  <button
    type="button"
    onClick={() => setShowBudgetCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1">
          আপনার মোট বাজেট (টাকা)
        </label>
        <input
          type="number"
          value={budgetTotal}
          onChange={(e) => setBudgetTotal(e.target.value)}
          placeholder="যেমন: 2000000"
          className="w-full p-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1">
          ফিনিশিংয়ের ধরন
        </label>
        <select
          value={budgetLevel}
          onChange={(e) => setBudgetLevel(e.target.value)}
          className="w-full p-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
        >
          <option value="standard">সাধারণ (Standard)</option>
          <option value="medium">মাঝারি (Medium)</option>
          <option value="premium">আধুনিক / প্রিমিয়াম</option>
        </select>
      </div>
    </div>

    {Number(budgetTotal) > 0 && (() => {
      const total = Number(budgetTotal);
      const phases =
        budgetLevel === "premium"
          ? [
              { name: "ডিজাইন ও অনুমোদন", pct: 5, color: "bg-slate-500", note: "ড্রয়িং, প্ল্যান, মাটি পরীক্ষা" },
              { name: "ফাউন্ডেশন ও বেইজ", pct: 13, color: "bg-amber-500", note: "মাটি কাটা, পিলার, গ্রেড বিম" },
              { name: "স্ট্রাকচার (কলাম ও ছাদ)", pct: 22, color: "bg-orange-500", note: "রড, সিমেন্ট, বালু, খোয়া" },
              { name: "গাঁথুনি ও প্লাস্টার", pct: 12, color: "bg-yellow-500", note: "ইট, বালু, সিমেন্ট, মিস্ত্রি বিল" },
              { name: "ইলেকট্রিক ও প্লাম্বিং", pct: 11, color: "bg-sky-500", note: "তার, পাইপ, উন্নত ফিটিংস" },
              { name: "দরজা ও জানালা", pct: 12, color: "bg-indigo-500", note: "ভালো কাঠ / থাই অ্যালুমিনিয়াম" },
              { name: "টাইলস, রং ও ফিনিশিং", pct: 20, color: "bg-emerald-500", note: "প্রিমিয়াম টাইলস, ডেকোরেশন, পেইন্ট" },
              { name: "জরুরি রিজার্ভ (বাফার)", pct: 5, color: "bg-rose-500", note: "অতিরিক্ত খরচ বা দাম বাড়া" },
            ]
          : budgetLevel === "medium"
          ? [
              { name: "ডিজাইন ও অনুমোদন", pct: 5, color: "bg-slate-500", note: "ড্রয়িং, প্ল্যান, মাটি পরীক্ষা" },
              { name: "ফাউন্ডেশন ও বেইজ", pct: 14, color: "bg-amber-500", note: "মাটি কাটা, পিলার, গ্রেড বিম" },
              { name: "স্ট্রাকচার (কলাম ও ছাদ)", pct: 24, color: "bg-orange-500", note: "রড, সিমেন্ট, বালু, খোয়া" },
              { name: "গাঁথুনি ও প্লাস্টার", pct: 14, color: "bg-yellow-500", note: "ইট, বালু, সিমেন্ট, মিস্ত্রি বিল" },
              { name: "ইলেকট্রিক ও প্লাম্বিং", pct: 10, color: "bg-sky-500", note: "তার, পাইপ, বাথরুম ফিটিংস" },
              { name: "দরজা ও জানালা", pct: 11, color: "bg-indigo-500", note: "কাঠ / থাই অ্যালুমিনিয়াম, গ্রিল" },
              { name: "টাইলস, রং ও ফিনিশিং", pct: 17, color: "bg-emerald-500", note: "ফ্লোর/ওয়াল টাইলস, পুটি, পেইন্ট" },
              { name: "জরুরি রিজার্ভ (বাফার)", pct: 5, color: "bg-rose-500", note: "অতিরিক্ত খরচ বা দাম বাড়া" },
            ]
          : [
              { name: "ডিজাইন ও অনুমোদন", pct: 5, color: "bg-slate-500", note: "ড্রয়িং, প্ল্যান, মাটি পরীক্ষা" },
              { name: "ফাউন্ডেশন ও বেইজ", pct: 15, color: "bg-amber-500", note: "মাটি কাটা, পিলার, গ্রেড বিম" },
              { name: "স্ট্রাকচার (কলাম ও ছাদ)", pct: 25, color: "bg-orange-500", note: "রড, সিমেন্ট, বালু, খোয়া" },
              { name: "গাঁথুনি ও প্লাস্টার", pct: 15, color: "bg-yellow-500", note: "ইট, বালু, সিমেন্ট, মিস্ত্রি বিল" },
              { name: "ইলেকট্রিক ও প্লাম্বিং", pct: 10, color: "bg-sky-500", note: "তার, পাইপ, সাধারণ ফিটিংস" },
              { name: "দরজা ও জানালা", pct: 10, color: "bg-indigo-500", note: "কাঠ / স্টিল ফ্রেম, গ্রিল" },
              { name: "টাইলস, রং ও ফিনিশিং", pct: 15, color: "bg-emerald-500", note: "বেসিক টাইলস, পুটি, পেইন্ট" },
              { name: "জরুরি রিজার্ভ (বাফার)", pct: 5, color: "bg-rose-500", note: "অতিরিক্ত খরচ বা দাম বাড়া" },
            ];

      return (
        <div className="space-y-3 pt-2">
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800">
            <strong>পরামর্শ:</strong> মোট বাজেটের আনুমানিক <strong>৩৫%–৪০%</strong> সাধারণত ফাউন্ডেশন ও ছাদেই খরচ হয়। ফিনিশিংয়ের জন্য আলাদা রিজার্ভ রাখা জরুরি।
          </div>

          <div className="space-y-2.5">
            {phases.map((item, idx) => {
              const amount = Math.round((total * item.pct) / 100);
              return (
                <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-800 mb-1">
                    <span>{idx + 1}. {item.name} (~{item.pct}%)</span>
                    <span className="text-emerald-700">{amount.toLocaleString("en-IN")} ৳</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-1">
                    <div
                      className={`h-full ${item.color} rounded-full`}
                      style={{ width: `${item.pct * 2.5}%`, maxWidth: "100%" }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">{item.note}</p>
                </div>
              );
            })}
          </div>
        </div>
      );
    })()}
  </div>
)}
  </div>

  {/* জমি ও পিলার মাপার ক্যালকুলেটর কার্ড */}
  {showLandCalc && (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 space-y-3">
      <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-slate-800 text-sm">জমি ও পিলার মাপ</h3>
  <button
    type="button"
    onClick={() => setShowLandCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setLandTab("diag")}
          className={`flex-1 py-1.5 rounded-xl text-xs font-bold ${
            landTab === "diag"
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          কর্ণ/৯০° কোণ
        </button>
        <button
          type="button"
          onClick={() => setLandTab("area")}
          className={`flex-1 py-1.5 rounded-xl text-xs font-bold ${
            landTab === "area"
              ? "bg-blue-600 text-white"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          জমির মাপ
        </button>
      </div>

      {landTab === "diag" ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                দৈর্ঘ্য (ফুট)
              </label>
              <input
                type="number"
                value={diagLen}
                onChange={(e) => setDiagLen(e.target.value)}
                placeholder="যেমন: 20"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                প্রস্থ (ফুট)
              </label>
              <input
                type="number"
                value={diagWidth}
                onChange={(e) => setDiagWidth(e.target.value)}
                placeholder="যেমন: 15"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>
          {Number(diagLen) > 0 && Number(diagWidth) > 0 && (() => {
            const l = Number(diagLen);
            const w = Number(diagWidth);
            const d = Math.sqrt(l * l + w * w);
            const ft = Math.floor(d);
            const inch = Math.round((d - ft) * 12);
            return (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 space-y-1">
                <p className="font-black text-blue-900 text-xs">
                  সঠিক কর্ণ (কোণাকুণি মাপ):
                </p>
                <p className="text-blue-800 text-xs">
                  • মোট দৈর্ঘ্য: <b>{d.toFixed(2)} ফুট</b>
                </p>
                <p className="text-blue-800 text-xs">
                  • ফুট ও ইঞ্চিতে: <b>{ft} ফুট {inch} ইঞ্চি</b>
                </p>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                উত্তর বাহু (ফুট)
              </label>
              <input
                type="number"
                value={landNorth}
                onChange={(e) => setLandNorth(e.target.value)}
                placeholder="যেমন: 50"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                দক্ষিণ বাহু (ফুট)
              </label>
              <input
                type="number"
                value={landSouth}
                onChange={(e) => setLandSouth(e.target.value)}
                placeholder="যেমন: 48"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                পূর্ব বাহু (ফুট)
              </label>
              <input
                type="number"
                value={landEast}
                onChange={(e) => setLandEast(e.target.value)}
                placeholder="যেমন: 40"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                পশ্চিম বাহু (ফুট)
              </label>
              <input
                type="number"
                value={landWest}
                onChange={(e) => setLandWest(e.target.value)}
                placeholder="যেমন: 42"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>
          {Number(landNorth) > 0 && Number(landSouth) > 0 && Number(landEast) > 0 && Number(landWest) > 0 && (() => {
            const avgLen = (Number(landNorth) + Number(landSouth)) / 2;
            const avgWid = (Number(landEast) + Number(landWest)) / 2;
            const sqft = avgLen * avgWid;
            const shotok = sqft / 435.6;
            const katha = sqft / 720;
            return (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 space-y-1">
                <p className="font-black text-blue-900 text-xs">
                  জমির আনুমানিক পরিমাপ:
                </p>
                <p className="text-blue-800 text-xs">
                  • মোট বর্গফুট: <b>{sqft.toFixed(2)} বর্গফুট</b>
                </p>
                <p className="text-blue-800 text-xs">
                  • শতাংশ / ডিসিম: <b>{shotok.toFixed(2)} শতাংশ</b>
                </p>
                <p className="text-blue-800 text-xs">
                  • কাঠা: <b>{katha.toFixed(2)} কাঠা</b>
                </p>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  )}
    {/* একক রূপান্তর ক্যালকুলেটর কার্ড */}
  {showUnitCalc && (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 space-y-3">
      <div className="flex items-center justify-between mb-2">
  <h3 className="font-bold text-slate-800 text-sm">সহজ একক রূপান্তর (Unit Converter)</h3>
  <button
    type="button"
    onClick={() => setShowUnitCalc(false)}
    className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
  >
    ✕
  </button>
</div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">
            মান লিখুন
          </label>
          <input
            type="number"
            value={unitVal}
            onChange={(e) => setUnitVal(e.target.value)}
            placeholder="যেমন: 10"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">
            কোন একক?
          </label>
          <select
            value={unitType}
            onChange={(e) => setUnitType(e.target.value)}
            className="w-full px-2 py-2 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="shotok">শতাংশ → বর্গফুট/কাঠা</option>
            <option value="katha">কাঠা → বর্গফুট/শতাংশ</option>
            <option value="meter">মিটার → ফুট/ইঞ্চি</option>
            <option value="inch">ইঞ্চি → মিলিমিটার/ফুট</option>
          </select>
        </div>
      </div>

      {Number(unitVal) > 0 && (() => {
        const v = Number(unitVal);
        if (unitType === "shotok") {
          return (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 space-y-1 text-xs text-orange-900">
              <p>• বর্গফুট: <b>{(v * 435.6).toFixed(2)} বর্গফুট</b></p>
              <p>• কাঠা: <b>{((v * 435.6) / 720).toFixed(2)} কাঠা</b></p>
            </div>
          );
        }
        if (unitType === "katha") {
          return (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 space-y-1 text-xs text-orange-900">
              <p>• বর্গফুট: <b>{(v * 720).toFixed(2)} বর্গফুট</b></p>
              <p>• শতাংশ: <b>{((v * 720) / 435.6).toFixed(2)} শতাংশ</b></p>
            </div>
          );
        }
        if (unitType === "meter") {
          return (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 space-y-1 text-xs text-orange-900">
              <p>• ফুট: <b>{(v * 3.28084).toFixed(2)} ফুট</b></p>
              <p>• ইঞ্চি: <b>{(v * 39.3701).toFixed(2)} ইঞ্চি</b></p>
            </div>
          );
        }
        return (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 space-y-1 text-xs text-orange-900">
            <p>• মিলিমিটার: <b>{(v * 25.4).toFixed(2)} মিমি</b></p>
            <p>• ফুট: <b>{(v / 12).toFixed(2)} ফুট</b></p>
          </div>
        );
      })()}
    </div>
  )}
    {/* খরচের খাতা কার্ড */}
  {showExpenseCalc && (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-black text-emerald-900">
          📒 দৈনিক খরচের খাতা
        </h4>
        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
          মোট: ৳{expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0).toLocaleString()}
        </span>
        <button
  type="button"
  onClick={() => setShowExpenseCalc(false)}
  className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
>
  ✕
</button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          value={expTitle}
          onChange={(e) => setExpTitle(e.target.value)}
          placeholder="কীসের খরচ? (যেমন: ১০ বস্তা সিমেন্ট)"
          className="col-span-2 w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <input
          type="number"
          value={expAmount}
          onChange={(e) => setExpAmount(e.target.value)}
          placeholder="টাকার পরিমাণ (৳)"
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <button
          type="button"
          onClick={() => {
            if (!expTitle.trim() || !Number(expAmount)) return;
            const newItem = {
              id: Date.now(),
              title: expTitle.trim(),
              amount: Number(expAmount),
              date: new Date().toLocaleDateString("bn-BD"),
            };
            const updated = [newItem, ...expenses];
            setExpenses(updated);
            localStorage.setItem("nz_expenses", JSON.stringify(updated));
            setExpTitle("");
            setExpAmount("");
          }}
          className="w-full bg-emerald-600 text-white rounded-xl py-2 text-xs font-bold"
        >
          + যোগ করুন
        </button>
      </div>

      {expenses.length > 0 ? (
        <div className="space-y-1.5 max-h-48 overflow-y-auto pt-1">
          {expenses.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs"
            >
              <div>
                <p className="font-bold text-slate-800">{item.title}</p>
                <p className="text-[10px] text-slate-500">{item.date}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-black text-emerald-700">৳{item.amount}</span>
                <button
                  type="button"
                  onClick={() => {
                    const updated = expenses.filter((e) => e.id !== item.id);
                    setExpenses(updated);
                    localStorage.setItem("nz_expenses", JSON.stringify(updated));
                  }}
                  className="text-red-500 font-bold px-1"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-[11px] text-slate-400 py-2">
          এখনো কোনো খরচ যোগ করা হয়নি।
        </p>
      )}
    </div>
  )}
    {/* মিস্ত্রির হাজিরা ও পেমেন্ট হিসাব কার্ড */}
  {showAttendCalc && (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-black text-purple-900">
          👷 মিস্ত্রির হাজিরা ও পেমেন্ট
        </h4>
        <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg">
          মোট দেওয়া: ৳{attendances.reduce((sum, item) => sum + Number(item.pay || 0), 0).toLocaleString()}
        </span>
        <button
  type="button"
  onClick={() => setShowAttendCalc(false)}
  className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
>
  ✕
</button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          value={attName}
          onChange={(e) => setAttName(e.target.value)}
          placeholder="মিস্ত্রি/জোগালির নাম"
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <select
          value={attStatus}
          onChange={(e) => setAttStatus(e.target.value)}
          className="w-full px-2 py-2 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="পূর্ণ হাজিরা">পূর্ণ হাজিরা</option>
          <option value="অর্ধেক হাজিরা">অর্ধেক হাজিরা</option>
          <option value="অগ্রিম/পেমেন্ট">অগ্রিম/পেমেন্ট</option>
        </select>
        <input
          type="number"
          value={attPay}
          onChange={(e) => setAttPay(e.target.value)}
          placeholder="টাকা / মজুরি (৳)"
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <button
          type="button"
          onClick={() => {
            if (!attName.trim()) return;
            const newItem = {
              id: Date.now(),
              name: attName.trim(),
              status: attStatus,
              pay: Number(attPay) || 0,
              date: new Date().toLocaleDateString("bn-BD"),
            };
            const updated = [newItem, ...attendances];
            setAttendances(updated);
            localStorage.setItem("nz_attendances", JSON.stringify(updated));
            setAttName("");
            setAttPay("");
          }}
          className="w-full bg-purple-600 text-white rounded-xl py-2 text-xs font-bold"
        >
          + সংরক্ষণ করুন
        </button>
      </div>

      {attendances.length > 0 ? (
        <div className="space-y-1.5 max-h-48 overflow-y-auto pt-1">
          {attendances.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs"
            >
              <div>
                <p className="font-bold text-slate-800">
                  {item.name} <span className="text-[10px] font-semibold text-purple-600">({item.status})</span>
                </p>
                <p className="text-[10px] text-slate-500">{item.date}</p>
              </div>
              <div className="flex items-center gap-2">
                {item.pay > 0 && (
                  <span className="font-black text-purple-700">৳{item.pay}</span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const updated = attendances.filter((a) => a.id !== item.id);
                    setAttendances(updated);
                    localStorage.setItem("nz_attendances", JSON.stringify(updated));
                  }}
                  className="text-red-500 font-bold px-1"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-center text-[11px] text-slate-400 py-2">
          এখনো কোনো হাজিরা বা পেমেন্ট যোগ করা হয়নি।
        </p>
      )}
    </div>
  )}
    {/* কাজের চেকলিস্ট ও গাইড কার্ড */}
  {showCheckCalc && (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-black text-teal-900">
          ✅ নির্মাণ কাজের চেকলিস্ট ও গাইড
        </h4>
        <span className="text-[11px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-lg">
          সম্পন্ন: {checkedItems.length}/৭
        </span>
        <button
  type="button"
  onClick={() => setShowCheckCalc(false)}
  className="text-sm font-bold text-slate-400 hover:text-rose-500 px-2 py-0.5 rounded-lg"
>
  ✕
</button>
      </div>

      <div className="space-y-2">
        {[
          { id: 1, title: "ইট যাচাই", desc: "দুটি ইট ঠুকলে ধাতব শব্দ হবে ও ২৪ ঘণ্টা পানিতে ভেজালে ২০% এর বেশি পানি টানবে না।" },
          { id: 2, title: "সিমেন্ট যাচাই", desc: "বস্তার ভেতর হাত দিলে ঠান্ডা লাগবে এবং কোনো দানা বা জমাট বাঁধা থাকবে না।" },
          { id: 3, title: "বালির কাদা টেস্ট", desc: "বোতলে বালি ও পানি দিয়ে ঝাঁকালে কাদার স্তর ৫%-এর কম হতে হবে।" },
          { id: 4, title: "ছাদ ঢালাইয়ের আগে শাটারিং", desc: "খুঁটি বা প্রপস শক্ত ও সোজা আছে কি না এবং ফাঁকা জায়গায় টেপ/পলিথিন দেওয়া হয়েছে কি না দেখুন।" },
          { id: 5, title: "রডের বাইন্ডিং ও কভারিং", desc: "ছাদের রডের নিচে ৩/৪ ইঞ্চি ক্লিয়ার কভারিং ব্লক এবং সব জয়েন্টে জিআই তার দিয়ে বাঁধাই নিশ্চিত করুন।" },
          { id: 6, title: "প্লাস্টারের আগে দেয়াল ভেজানো", desc: "প্লাস্টার শুরু করার অন্তত ২৪ ঘণ্টা আগে ইটের দেয়াল ভালোভাবে পানি দিয়ে ভিজিয়ে নিন।" },
          { id: 7, title: "ঢালাইয়ের পর কিউরিং", desc: "ছাদ ঢালাইয়ের পরদিন থেকেই টানা ১৪ থেকে ২১ দিন পানি জমিয়ে রাখুন।" },
        ].map((item) => {
          const isDone = checkedItems.includes(item.id);
          return (
            <div
              key={item.id}
              onClick={() => {
                const updated = isDone
                  ? checkedItems.filter((i) => i !== item.id)
                  : [...checkedItems, item.id];
                setCheckedItems(updated);
                localStorage.setItem("nz_checklist", JSON.stringify(updated));
              }}
              className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                isDone
                  ? "bg-teal-50 border-teal-200"
                  : "bg-slate-50 border-slate-100"
              }`}
            >
              <input
                type="checkbox"
                checked={isDone}
                onChange={() => {}}
                className="mt-0.5 accent-teal-600 w-4 h-4"
              />
              <div>
                <p className={`text-xs font-bold ${isDone ? "line-through text-teal-800" : "text-slate-800"}`}>
                  {item.title}
                </p>
                <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  )}
</div>
            {/* এডমিন প্রবেশ অপশন (হোমের মূল ৫ অপশনের বাইরে, একদম নিচে আলাদা করে) */}
            <div className="pt-2 pb-4 flex justify-center">
              <button
                onClick={() => setActiveTab("admin")}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 bg-slate-200/80 hover:bg-slate-300/80 px-4 py-2 rounded-full transition"
              >
                🔐 এডমিন প্যানেল প্রবেশ
              </button>
            </div>
        </div> 
        )}
                    <div className="flex items-center justify-center gap-2 pt-1 pb-2">
              <button
                type="button"
                onClick={() => setPolicyModal("privacy")}
                className="text-xs font-bold text-slate-700 underline px-2 py-1"
              >
                গোপনীয়তা নীতি
              </button>
              <span className="text-slate-400">•</span>
              <button
                type="button"
                onClick={() => setPolicyModal("terms")}
                className="text-xs font-bold text-slate-700 underline px-2 py-1"
              >
                শর্তাবলি ও নিয়মাবলি
              </button>
            </div>
        
                {/* ========================================== */}
        {/* ১৪. মিস্ত্রি, দোকান ও অন্যান্য সার্ভিস প্রোভাইডার */}
        {/* ========================================== */}
        {(activeTab === "mistri" ||
          activeTab === "shops" ||
          activeTab === "providers") && (
          <div className="space-y-4">
            {/* পেজ শিরোনাম */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  {activeTab === "mistri" && "👷 দক্ষ মিস্ত্রিদের তালিকা"}
                  {activeTab === "shops" && "🏪 নির্মাণ সামগ্রী বিক্রেতা ও দোকান"}
                  {activeTab === "providers" &&
                    "🛠️ অন্যান্য সার্ভিস প্রোভাইডার (মিস্ত্রি ও দোকান বাদে)"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  বিভাগ, জেলা, থানা ও ধরন অনুযায়ী খুঁজে নিন
                </p>
              </div>
              <button
                onClick={resetLocationFilters}
                className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200"
              >
                ফিল্টার রিসেট
              </button>
            </div>

            {/* সার্চ ও ঠিকানা ফিল্টার বক্স */}
            <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200 space-y-2.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="নাম, এলাকা বা কাজের ধরন লিখে খুঁজুন..."
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <select
                  value={filterDivision}
                  onChange={(e) => {
                    setFilterDivision(e.target.value);
                    setFilterDistrict("");
                    setFilterUpazila("");
                  }}
                  className="border border-slate-300 rounded-xl px-2.5 py-2 text-xs bg-white"
                >
                  <option value="">সকল বিভাগ</option>
                  {ALL_DIVISIONS.map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>

                <select
                  value={filterDistrict}
                  onChange={(e) => {
                    setFilterDistrict(e.target.value);
                    setFilterUpazila("");
                  }}
                  disabled={!filterDivision}
                  className="border border-slate-300 rounded-xl px-2.5 py-2 text-xs bg-white disabled:bg-slate-100"
                >
                  <option value="">সকল জেলা</option>
                  {(DIVISIONS_DATA[filterDivision] || []).map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>

                <select
                  value={filterUpazila}
                  onChange={(e) => setFilterUpazila(e.target.value)}
                  disabled={!filterDistrict}
                  className="border border-slate-300 rounded-xl px-2.5 py-2 text-xs bg-white disabled:bg-slate-100"
                >
                  <option value="">সকল থানা/উপজেলা</option>
                  {(UPAZILAS_DATA[filterDistrict] || []).map((upz) => (
                    <option key={upz} value={upz}>
                      {upz}
                    </option>
                  ))}
                </select>

                <select
                  value={filterSubCategory}
                  onChange={(e) => setFilterSubCategory(e.target.value)}
                  className="border border-slate-300 rounded-xl px-2.5 py-2 text-xs bg-white"
                >
                  <option value="">
                    {activeTab === "shops" ? "সকল নির্মাণ সামগ্রী" : "সকল পেশা/ধরন"}
                  </option>
                  {activeTab === "mistri" &&
                    MISTRI_PROFESSIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  {activeTab === "shops" &&
                    MATERIAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  {activeTab === "providers" &&
                    OTHER_SERVICE_PROFESSIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* ক. মিস্ত্রিদের কার্ড তালিকা */}
            {activeTab === "mistri" && (
              <div className="space-y-3">
                {activeMistris.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
                    এই এলাকায় এখনো কোনো সক্রিয় মিস্ত্রি পাওয়া যায়নি।
                  </div>
                ) : (
                  activeMistris.map((m) => (
                    <div
                      key={m.id}
                      className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          {m.photoURL && (
  <img
    src={m.photoURL}
    alt={m.name}
    className="w-12 h-12 rounded-full object-cover border border-emerald-500 mb-2"
  />
)}
                          <span className="inline-block bg-emerald-100 text-emerald-800 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">
                            {m.profession}
                          </span>
                          <h3 className="text-base font-black text-slate-900 mt-1">
                            {m.name}
                            <span
  title="ভেরিফাইড ও সক্রিয়"
  className="inline-flex items-center justify-center w-4 h-4 ml-1 rounded-full bg-blue-500 text-white text-[10px] font-black align-middle"
>
  ✓
</span>
                          </h3>
                          {m.experience && (
                            <p className="text-xs font-bold text-amber-700">
                              অভিজ্ঞতা: {m.experience}
                            </p>
                          )}
                        </div>
                                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <a
                    href={`tel:${m.phone}`}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow"
                  >
                    📞 কল করুন
                  </a>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`https://wa.me/88${(m.phone || "").replace(/\D/g, "").replace(/^88/, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-green-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow"
                    >
                      💬 WA
                    </a>
                    <button
                      onClick={() => {
                        const text = `মিস্ত্রি: ${m.name} (${m.profession})\nএলাকা: ${m.upazila}, ${m.district}\nফোন: ${m.phone}\nনির্মাণ-জোন: ${window.location.href}`;
                        if (navigator.share) {
                          navigator.share({ title: "নির্মাণ-জোন", text });
                        } else {
                          navigator.clipboard?.writeText(text);
                          alert("তথ্য কপি হয়েছে!");
                        }
                      }}
                      className="bg-slate-200 text-slate-700 text-[11px] font-bold px-2.5 py-1 rounded-lg"
                    >
                      🔗 শেয়ার
                    </button>
                  </div>
                </div>
                      </div>
                      <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-xl">
                        📍 {m.villageOrMoholla ? `${m.villageOrMoholla}, ` : ""}
                        {m.ward ? `${m.ward}, ` : ""}
                        {m.unionName ? `${m.unionName}, ` : ""}
                        {m.upazila}, {m.district} ({m.division})
                      </p>
                      <p className="text-xs font-bold text-slate-700">
                        মোবাইল: {m.phone}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* খ. নির্মাণ সামগ্রী দোকানদারদের কার্ড তালিকা */}
            {activeTab === "shops" && (
              <div className="space-y-3">
                {activeShops.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
                    এই এলাকায় এখনো কোনো নির্মাণ সামগ্রীর দোকান যুক্ত হয়নি।
                  </div>
                ) : (
                  activeShops.map((shop) => (
                    <div
                      key={shop.id}
                      className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          {shop.photoURL && (
  <img
    src={shop.photoURL}
    alt={shop.shopName || shop.name}
    className="w-12 h-12 rounded-full object-cover border border-sky-500 mb-2"
  />
)}
                          <span className="inline-block bg-sky-100 text-sky-800 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">
                            নির্মাণ সামগ্রী বিক্রেতা
                          </span>
                          <h3 className="text-base font-black text-slate-900 mt-1">
                            🏪 {shop.shopName}
                            <span
  title="ভেরিফাইড ও সক্রিয়"
  className="inline-flex items-center justify-center w-4 h-4 ml-1 rounded-full bg-blue-500 text-white text-[10px] font-black align-middle"
>
  ✓
</span>
                          </h3>
                          <p className="text-xs text-slate-600 font-semibold">
                            স্বত্বাধিকারী: {shop.name} • 📞 {shop.phone}
                          </p>
                        </div>
                                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <a
                    href={`tel:${shop.phone}`}
                    className="bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow"
                  >
                    📞 কল করুন
                  </a>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`https://wa.me/88${(shop.phone || "").replace(/\D/g, "").replace(/^88/, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-green-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow"
                    >
                      💬 WA
                    </a>
                    <button
                      onClick={() => {
                        const text = `দোকান: ${shop.shopName} (স্বত্বাধিকারী: ${shop.name})\nফোন: ${shop.phone}\nনির্মাণ-জোন: ${window.location.href}`;
                        if (navigator.share) {
                          navigator.share({ title: "নির্মাণ-জোন", text });
                        } else {
                          navigator.clipboard?.writeText(text);
                          alert("তথ্য কপি হয়েছে!");
                        }
                      }}
                      className="bg-slate-200 text-slate-700 text-[11px] font-bold px-2.5 py-1 rounded-lg"
                    >
                      🔗 শেয়ার
                    </button>
                  </div>
                </div>
                      </div>

                      {/* দোকানে যা যা পণ্য পাওয়া যায় */}
                      <div className="space-y-1">
                        <p className="text-[11px] font-extrabold text-slate-700">
                          দোকানে উপলব্ধ নির্মাণ সামগ্রীসমূহ:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(shop.shopCategories || []).map((item) => (
                            <span
                              key={item}
                              className="bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold px-2.5 py-0.5 rounded-lg"
                            >
                              ✓ {item}
                            </span>
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-xl">
                        📍 {shop.villageOrMoholla ? `${shop.villageOrMoholla}, ` : ""}
                        {shop.ward ? `${shop.ward}, ` : ""}
                        {shop.unionName ? `${shop.unionName}, ` : ""}
                        {shop.upazila}, {shop.district} ({shop.division})
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* গ. অন্যান্য সার্ভিস প্রোভাইডারদের তালিকা (মিস্ত্রি ও দোকান বাদে) */}
            {activeTab === "providers" && (
              <div className="space-y-3">
                {activeOtherProviders.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
                    এই এলাকায় এখনো কোনো অন্যান্য সার্ভিস প্রোভাইডার পাওয়া যায়নি।
                  </div>
                ) : (
                  activeOtherProviders.map((prov) => (
                    <div
                      key={prov.id}
                      className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block bg-purple-100 text-purple-800 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">
                            {prov.profession}
                          </span>
                          {prov.photoURL && (
  <img
    src={prov.photoURL}
    alt={prov.name}
    className="w-12 h-12 rounded-full object-cover border border-purple-500 mb-2"
  />
)}
                          <h3 className="text-base font-black text-slate-900 mt-1">
                            {prov.name}
                            <span
  title="ভেরিফাইড ও সক্রিয়"
  className="inline-flex items-center justify-center w-4 h-4 ml-1 rounded-full bg-blue-500 text-white text-[10px] font-black align-middle"
>
  ✓
</span>
                          </h3>
                          {prov.experience && (
                            <p className="text-xs font-bold text-slate-600">
                              অভিজ্ঞতা: {prov.experience}
                            </p>
                          )}
                        </div>
                                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <a
                    href={`tel:${prov.phone}`}
                    className="bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow"
                  >
                    📞 কল করুন
                  </a>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`https://wa.me/88${(prov.phone || "").replace(/\D/g, "").replace(/^88/, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-green-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg shadow"
                    >
                      💬 WA
                    </a>
                    <button
                      onClick={() => {
                        const text = `সার্ভিস প্রোভাইডার: ${prov.name}\nএলাকা: ${prov.upazila}, ${prov.district}\nফোন: ${prov.phone}\nনির্মাণ-জোন: ${window.location.href}`;
                        if (navigator.share) {
                          navigator.share({ title: "নির্মাণ-জোন", text });
                        } else {
                          navigator.clipboard?.writeText(text);
                          alert("তথ্য কপি হয়েছে!");
                        }
                      }}
                      className="bg-slate-200 text-slate-700 text-[11px] font-bold px-2.5 py-1 rounded-lg"
                    >
                      🔗 শেয়ার
                    </button>
                  </div>
                </div>
                      </div>
                      <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-xl">
                        📍 {prov.villageOrMoholla ? `${prov.villageOrMoholla}, ` : ""}
                        {prov.ward ? `${prov.ward}, ` : ""}
                        {prov.unionName ? `${prov.unionName}, ` : ""}
                        {prov.upazila}, {prov.district} ({prov.division})
                      </p>
                      <p className="text-xs font-bold text-slate-700">
                        মোবাইল: {prov.phone}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
                          {/* ========================================== */}
        {/* ১৫. কাজের পোস্ট (মালিক/মহাজনদের পোস্ট, এডিট ও ডিলিট) */}
        {/* ========================================== */}
        {activeTab === "jobs" && (
          <JobBoardSection
            jobs={filteredJobs}
            allJobs={jobs}
            setJobs={setJobs}
            currentUser={currentUser}
            setActiveTab={setActiveTab}
            showToast={showToast}
            filterDivision={filterDivision}
            setFilterDivision={setFilterDivision}
            filterDistrict={filterDistrict}
            setFilterDistrict={setFilterUpazila ? setFilterDistrict : () => {}}
            filterUpazila={filterUpazila}
            setFilterUpazila={setFilterUpazila}
            filterSubCategory={filterSubCategory}
            setFilterSubCategory={setFilterSubCategory}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            resetLocationFilters={resetLocationFilters}
          />
        )}
                {/* ========================================== */}
        {/* ১৬. অ্যাকাউন্ট (মালিক ফ্রি / প্রোভাইডার রেজিস্ট্রেশন ও পেমেন্ট) */}
        {/* ========================================== */}
        {activeTab === "account" && (
          <AccountSection
            users={users}
            setUsers={setUsers}
            currentUser={currentUser}
            setCurrentUserId={setCurrentUserId}
            showToast={showToast}
            setActiveTab={setActiveTab}
            photoURL={photoURL}
uploadingPhoto={uploadingPhoto}
handleProfilePhotoUpload={handleProfilePhotoUpload}
          />
        )}

        {/* ========================================== */}
        {/* ১৭. এডমিন প্যানেল */}
        {/* ========================================== */}
        {activeTab === "admin" && (
          <AdminSection
            users={users}
            setUsers={setUsers}
            jobs={jobs}
            setJobs={setJobs}
            sortedProviders={sortedProvidersForAdmin}
            ownerUsers={ownerUsersList}
            showToast={showToast}
            adminPinFromDb={adminPinFromDb}
          />
        )}
      </main>

      {/* ========================================== */}
      {/* ১৮. নিচের ফিক্সড নেভিগেশন বার (৬টি অপশন) */}
      {/* ========================================== */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-slate-200 shadow-2xl z-40">
        <div className="max-w-3xl mx-auto px-1 py-1.5 grid grid-cols-6 gap-0.5 text-center">
          <button
            onClick={() => {
              resetLocationFilters();
              setActiveTab("home");
            }}
            className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center transition ${
              activeTab === "home"
                ? "bg-emerald-100 text-emerald-900 font-black"
                : "text-slate-600 hover:bg-slate-100 font-semibold"
            }`}
          >
            <span className="text-base leading-none">🏠</span>
            <span className="text-[10px] mt-1 leading-tight">হোম</span>
          </button>

          <button
            onClick={() => {
              resetLocationFilters();
              setActiveTab("mistri");
            }}
            className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center transition ${
              activeTab === "mistri"
                ? "bg-emerald-100 text-emerald-900 font-black"
                : "text-slate-600 hover:bg-slate-100 font-semibold"
            }`}
          >
            <span className="text-base leading-none">👷</span>
            <span className="text-[10px] mt-1 leading-tight">মিস্ত্রি</span>
          </button>

          <button
            onClick={() => {
              resetLocationFilters();
              setActiveTab("jobs");
            }}
            className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center transition ${
              activeTab === "jobs"
                ? "bg-amber-100 text-amber-900 font-black"
                : "text-slate-600 hover:bg-slate-100 font-semibold"
            }`}
          >
            <span className="text-base leading-none">📋</span>
            <span className="text-[10px] mt-1 leading-tight">কাজের পোস্ট</span>
          </button>

          <button
            onClick={() => {
              resetLocationFilters();
              setActiveTab("shops");
            }}
            className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center transition ${
              activeTab === "shops"
                ? "bg-sky-100 text-sky-900 font-black"
                : "text-slate-600 hover:bg-slate-100 font-semibold"
            }`}
          >
            <span className="text-base leading-none">🏪</span>
            <span className="text-[10px] mt-1 leading-tight">দোকান</span>
          </button>

          <button
            onClick={() => {
              resetLocationFilters();
              setActiveTab("providers");
            }}
            className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center transition ${
              activeTab === "providers"
                ? "bg-purple-100 text-purple-900 font-black"
                : "text-slate-600 hover:bg-slate-100 font-semibold"
            }`}
          >
            <span className="text-base leading-none">🛠️</span>
            <span className="text-[10px] mt-1 leading-tight">
              অন্যান্য সার্ভিস প্রোভাইডার
            </span>
          </button>

          <button
            onClick={() => setActiveTab("account")}
            className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center transition ${
              activeTab === "account"
                ? "bg-rose-100 text-rose-900 font-black"
                : "text-slate-600 hover:bg-slate-100 font-semibold"
            }`}
          >
            <span className="text-base leading-none">👤</span>
            <span className="text-[10px] mt-1 leading-tight">একাউন্ট</span>
          </button>
        </div>
      </nav>
            {policyModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full max-h-[82vh] flex flex-col overflow-hidden shadow-xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPolicyModal("privacy")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                    policyModal === "privacy"
                      ? "bg-emerald-700 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  গোপনীয়তা নীতি
                </button>
                <button
                  type="button"
                  onClick={() => setPolicyModal("terms")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black ${
                    policyModal === "terms"
                      ? "bg-emerald-700 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  শর্তাবলি ও নিয়মাবলি
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                className="text-xs font-black text-rose-600 px-2 py-1"
              >
                ✕ বন্ধ
              </button>
            </div>

            <div className="p-4 overflow-y-auto text-xs text-slate-700 space-y-2.5 leading-relaxed">
              {policyModal === "privacy" ? (
                <>
                  <h3 className="text-sm font-black text-slate-900">
                    গোপনীয়তা নীতি (Privacy Policy) — নির্মাণ-জোন
                  </h3>
                  <p>
                    <strong>১. সংগৃহীত তথ্য:</strong> অ্যাকাউন্ট ও প্রোফাইল তৈরির সময় নাম, ফোন নম্বর, দোকানের বা প্রতিষ্ঠানের নাম, পেশা, ঠিকানা এবং কাজের পোস্ট সংক্রান্ত তথ্য সংরক্ষণ করা হয়।
                  </p>
                  <p>
                    <strong>২. পেমেন্ট তথ্য:</strong> সাবস্ক্রিপশন বা তালিকাভুক্তির পেমেন্ট যাচাইয়ের জন্য পেমেন্ট মাধ্যম, প্রেরক নম্বর, ট্রানজেকশন ID (TrxID), পরিমাণ এবং অনুমোদন/মেয়াদের তথ্য রাখা হয়। আপনার কোনো পিন বা পাসওয়ার্ড সংরক্ষণ করা হয় না।
                  </p>
                  <p>
                    <strong>৩. তথ্যের ব্যবহার:</strong> কাস্টমার, কাজের মালিক ও সার্ভিস প্রোভাইডার/দোকানদারদের মধ্যে সংযোগ স্থাপন, পেমেন্ট যাচাই, ডুপ্লিকেট TrxID প্রতিরোধ এবং সেবা মানোন্নয়নে তথ্য ব্যবহার করা হয়।
                  </p>
                  <p>
                    <strong>৪. তথ্য সুরক্ষা:</strong> ডেটা সংরক্ষণে নিরাপদ ক্লাউড ডেটাবেজ ব্যবস্থা ব্যবহার করা হয় এবং প্রোভাইডারদের যোগাযোগের তথ্য গ্রাহকদের দেখানো হতে পারে।
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-sm font-black text-slate-900">
                    শর্তাবলি ও নিয়মাবলি (Terms & Conditions) — নির্মাণ-জোন
                  </h3>
                  <p>
                    <strong>১. প্ল্যাটফর্মের ভূমিকা:</strong> নির্মাণ-জোন একটি ডিজিটাল সংযোগ ও তথ্যভিত্তিক প্ল্যাটফর্ম। কাজের মান, দরদাম, সময়সূচি বা লেনদেনের চূড়ান্ত দায়ভার সংশ্লিষ্ট ব্যবহারকারী ও প্রোভাইডারের নিজস্ব।
                  </p>
                  <p>
                    <strong>২. সঠিক তথ্য ও আচরণ:</strong> সঠিক নাম, ফোন নম্বর ও ঠিকানা দিতে হবে। ভুয়া অ্যাকাউন্ট, বিভ্রান্তিকর তথ্য বা বেআইনি কনটেন্ট দেওয়া সম্পূর্ণ নিষিদ্ধ।
                  </p>
                  <p>
                    <strong>৩. পেমেন্ট ও TrxID নিয়ম:</strong> নির্ধারিত ফি ও মেয়াদ প্রযোজ্য। ভুল বা ইতিপূর্বে ব্যবহৃত TrxID দিলে আবেদন বাতিল বা আটকে যেতে পারে এবং অনুমোদিত ফি সাধারণত অফেরতযোগ্য।
                  </p>
                  <p>
                    <strong>৪. অ্যাকাউন্ট ব্যবস্থা:</strong> শর্ত লঙ্ঘন বা প্রতারণার চেষ্টা করলে এডমিন অ্যাকাউন্ট ব্লক বা ডিলিট করার অধিকার সংরক্ষণ করে।
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
            }
          // ==========================================
// ১৯. পূর্ণাঙ্গ ঠিকানা সিলেক্টর কম্পোনেন্ট
// ==========================================
function AddressSelector({
  division,
  setDivision,
  district,
  setDistrict,
  upazila,
  setUpazila,
  unionName,
  setUnionName,
  ward,
  setWard,
  villageOrMoholla,
  setVillageOrMoholla,
}) {
  const districts = division ? DIVISIONS_DATA[division] || [] : [];
  const upazilas = district ? UPAZILAS_DATA[district] || [] : [];

  return (
    <div className="space-y-2.5 bg-slate-50 p-3 rounded-2xl border border-slate-200">
      <p className="text-xs font-extrabold text-slate-800">
        📍 পূর্ণাঙ্গ ঠিকানা (বিভাগ, জেলা, থানা/উপজেলা, ইউনিয়ন, ওয়ার্ড ও এলাকা)
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <select
          value={division}
          onChange={(e) => {
            setDivision(e.target.value);
            setDistrict("");
            setUpazila("");
          }}
          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
          required
        >
          <option value="">বিভাগ সিলেক্ট করুন *</option>
          {ALL_DIVISIONS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={district}
          onChange={(e) => {
            setDistrict(e.target.value);
            setUpazila("");
          }}
          disabled={!division}
          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white disabled:bg-slate-100"
          required
        >
          <option value="">জেলা সিলেক্ট করুন *</option>
          {districts.map((dist) => (
            <option key={dist} value={dist}>
              {dist}
            </option>
          ))}
        </select>

        <select
          value={upazila}
          onChange={(e) => setUpazila(e.target.value)}
          disabled={!district}
          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white disabled:bg-slate-100"
          required
        >
          <option value="">থানা / উপজেলা সিলেক্ট করুন *</option>
          {upazilas.map((upz) => (
            <option key={upz} value={upz}>
              {upz}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <input
          type="text"
          value={unionName}
          onChange={(e) => setUnionName(e.target.value)}
          placeholder="ইউনিয়ন বা পৌরসভার নাম *"
          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
          required
        />

        <select
          value={ward}
          onChange={(e) => setWard(e.target.value)}
          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
        >
          <option value="">ওয়ার্ড নং সিলেক্ট করুন</option>
          {WARD_LIST.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={villageOrMoholla}
          onChange={(e) => setVillageOrMoholla(e.target.value)}
          placeholder="গ্রাম / মহল্লা / বাড়ির ঠিকানা"
          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
        />
      </div>
    </div>
  );
}

// ==========================================
// ২০. কাজের পোস্ট বোর্ড (নতুন পোস্ট, এডিট ও ডিলিট)
// ==========================================
function JobBoardSection({
  jobs,
  allJobs,
  setJobs,
  currentUser,
  setActiveTab,
  showToast,
  filterDivision,
  setFilterDivision,
  filterDistrict,
  setFilterDistrict,
  filterUpazila,
  setFilterUpazila,
  filterSubCategory,
  setFilterSubCategory,
  searchQuery,
  setSearchQuery,
  resetLocationFilters,
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(MISTRI_PROFESSIONS[0]);
  const [budgetOrRate, setBudgetOrRate] = useState("");
  const [details, setDetails] = useState("");
  const [division, setDivision] = useState(currentUser?.division || "");
  const [district, setDistrict] = useState(currentUser?.district || "");
  const [upazila, setUpazila] = useState(currentUser?.upazila || "");
  const [unionName, setUnionName] = useState(currentUser?.unionName || "");
  const [ward, setWard] = useState(currentUser?.ward || "");
  const [villageOrMoholla, setVillageOrMoholla] = useState(
    currentUser?.villageOrMoholla || ""
  );

  const resetJobForm = () => {
    setEditingJobId(null);
    setTitle("");
    setCategory(MISTRI_PROFESSIONS[0]);
    setBudgetOrRate("");
    setDetails("");
    setDivision(currentUser?.division || "");
    setDistrict(currentUser?.district || "");
    setUpazila(currentUser?.upazila || "");
    setUnionName(currentUser?.unionName || "");
    setWard(currentUser?.ward || "");
    setVillageOrMoholla(currentUser?.villageOrMoholla || "");
  };

  const handleOpenCreate = () => {
    if (!currentUser) {
      showToast("কাজের পোস্ট দিতে আগে একাউন্টে লগইন বা রেজিস্ট্রেশন করুন।");
      setActiveTab("account");
      return;
    }
    resetJobForm();
    setShowForm(true);
  };

  const handleStartEdit = (job) => {
    setEditingJobId(job.id);
    setTitle(job.title);
    setCategory(job.category);
    setBudgetOrRate(job.budgetOrRate || "");
    setDetails(job.details || "");
    setDivision(job.division || "");
    setDistrict(job.district || "");
    setUpazila(job.upazila || "");
    setUnionName(job.unionName || "");
    setWard(job.ward || "");
    setVillageOrMoholla(job.villageOrMoholla || "");
    setShowForm(true);
  };

  const handleDeleteJob = (jobId) => {
    if (!window.confirm("আপনি কি নিশ্চিত যে এই কাজের পোস্টটি ডিলিট করতে চান?")) return;
    setJobs((prev) => prev.filter((item) => item.id !== jobId));
    showToast("কাজের পোস্ট ডিলিট করা হয়েছে।");
  };

  const handleSaveJob = (e) => {
    e.preventDefault();
    if (!currentUser) {
      setActiveTab("account");
      return;
    }
    if (!title.trim() || !division || !district || !upazila || !unionName.trim()) {
      showToast("কাজের শিরোনাম ও প্রয়োজনীয় ঠিকানা পূরণ করুন।");
      return;
    }

    if (editingJobId) {
      setJobs((prev) =>
        prev.map((item) =>
          item.id === editingJobId
            ? {
                ...item,
                title: title.trim(),
                category,
                budgetOrRate: budgetOrRate.trim() || "আলোচনা সাপেক্ষে",
                details: details.trim(),
                division,
                district,
                upazila,
                unionName: unionName.trim(),
                ward,
                villageOrMoholla: villageOrMoholla.trim(),
                updatedAt: Date.now(),
              }
            : item
        )
      );
      showToast("কাজের পোস্ট সফলভাবে এডিট করা হয়েছে।");
    } else {
      const newJob = {
        id: `job-${Date.now()}`,
        ownerId: currentUser.id,
        ownerName: currentUser.name,
        ownerPhone: currentUser.phone,
        title: title.trim(),
        category,
        budgetOrRate: budgetOrRate.trim() || "আলোচনা সাপেক্ষে",
        details: details.trim(),
        division,
        district,
        upazila,
        unionName: unionName.trim(),
        ward,
        villageOrMoholla: villageOrMoholla.trim(),
        createdAt: Date.now(),
      };
      setJobs((prev) => [newJob, ...prev]);
      setDoc(doc(db, "jobs", newJob.id), newJob).catch((err) => {
  console.error("Job save error:", err);
});
      showToast("নতুন কাজের পোস্ট প্রকাশিত হয়েছে।");
    }

    setShowForm(false);
    resetJobForm();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-black text-slate-900">
            📋 কাজের পোস্ট ({allJobs.length} টি)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            মালিক/মহাজনরা কাজ পোস্ট করতে, ভুল হলে এডিট করতে এবং কাজ শেষে ডিলিট করতে পারবেন
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs px-3.5 py-2.5 rounded-xl shadow shrink-0"
        >
          + কাজ পোস্ট করুন
        </button>
      </div>

      {/* অল্পের মধ্যে পরিচ্ছন্ন কাজের পোস্ট / এডিট ফর্ম */}
      {showForm && (
        <form
          onSubmit={handleSaveJob}
          className="bg-white rounded-2xl p-4 shadow-md border-2 border-amber-400 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">
              {editingJobId ? "✏️ কাজের পোস্ট এডিট করুন" : "📝 নতুন কাজের পোস্ট"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetJobForm();
              }}
              className="text-xs font-bold text-rose-600 px-2 py-1"
            >
              বাতিল
            </button>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="কাজের শিরোনাম (যেমন: ২ তলা ভবনের ওয়্যারিং ও স্যানিটারি কাজ) *"
            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
            >
              {ALL_PROVIDER_PROFESSIONS.map((prof) => (
                <option key={prof} value={prof}>
                  {prof}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={budgetOrRate}
              onChange={(e) => setBudgetOrRate(e.target.value)}
              placeholder="দর / বাজেট (যেমন: দৈনিক ৮০০ টাকা বা কন্ট্রাক্ট)"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <textarea
            rows={2}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="কাজের সংক্ষিপ্ত বিবরণ (অল্প কথায় লিখুন)"
            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />

          <AddressSelector
            division={division}
            setDivision={setDivision}
            district={district}
            setDistrict={setDistrict}
            upazila={upazila}
            setUpazila={setUpazila}
            unionName={unionName}
            setUnionName={setUnionName}
            ward={ward}
            setWard={setWard}
            villageOrMoholla={villageOrMoholla}
            setVillageOrMoholla={setVillageOrMoholla}
          />

          <button
            type="submit"
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs py-2.5 rounded-xl shadow"
          >
            {editingJobId ? "পরিবর্তন সেভ করুন" : "কাজের পোস্ট প্রকাশ করুন"}
          </button>
        </form>
      )}

      {/* এলাকা ও ধরন অনুযায়ী কাজের ফিল্টার */}
      <div className="bg-white rounded-2xl p-3 shadow-sm border border-slate-200 space-y-2">
        <div className="flex items-center justify-between">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="কাজ বা এলাকা খুঁজুন..."
            className="w-full border border-slate-300 rounded-xl px-3 py-1.5 text-xs mr-2"
          />
          <button
            type="button"
            onClick={resetLocationFilters}
            className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-xl shrink-0"
          >
            রিসেট
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <select
            value={filterDivision}
            onChange={(e) => {
              setFilterDivision(e.target.value);
              setFilterDistrict("");
              setFilterUpazila("");
            }}
            className="border border-slate-300 rounded-xl px-2 py-1.5 text-xs bg-white"
          >
            <option value="">সকল বিভাগ</option>
            {ALL_DIVISIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={filterDistrict}
            onChange={(e) => {
              setFilterDistrict(e.target.value);
              setFilterUpazila("");
            }}
            disabled={!filterDivision}
            className="border border-slate-300 rounded-xl px-2 py-1.5 text-xs bg-white disabled:bg-slate-100"
          >
            <option value="">সকল জেলা</option>
            {(DIVISIONS_DATA[filterDivision] || []).map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>

          <select
            value={filterUpazila}
            onChange={(e) => setFilterUpazila(e.target.value)}
            disabled={!filterDistrict}
            className="border border-slate-300 rounded-xl px-2 py-1.5 text-xs bg-white disabled:bg-slate-100"
          >
            <option value="">সকল থানা</option>
            {(UPAZILAS_DATA[filterDistrict] || []).map((upz) => (
              <option key={upz} value={upz}>
                {upz}
              </option>
            ))}
          </select>
        </div>
      </div>
          <select
            value={filterSubCategory}
            onChange={(e) => setFilterSubCategory(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
          >
            <option value="">সকল পেশা</option>
            <option value="রাজমিস্ত্রি (Mason)">রাজমিস্ত্রি (Mason)</option>
            <option value="ইলেকট্রিশিয়ান">ইলেকট্রিশিয়ান</option>
            <option value="প্লাম্বার / পাইপ ফিটিং">প্লাম্বার / পাইপ ফিটিং</option>
            <option value="থাই অ্যালুমিনিয়াম ও গ্লাস">থাই অ্যালুমিনিয়াম ও গ্লাস</option>
            <option value="ওয়েল্ডিং / গ্রিল / ওয়ার্কশপ">ওয়েল্ডিং / গ্রিল / ওয়ার্কশপ</option>
            <option value="রং মিস্ত্রি / ডেকোরেশন">রং মিস্ত্রি / ডেকোরেশন</option>
            <option value="টাইলস মিস্ত্রি">টাইলস মিস্ত্রি</option>
          </select>
      
      {/* কাজের পোস্ট কার্ডসমূহ */}
      <div className="space-y-3">
        {jobs.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200">
            এই মুহূর্তে কোনো কাজের পোস্ট পাওয়া যায়নি।
          </div>
        ) : (
          jobs.map((job) => {
            const isOwnerOfJob =
              currentUser &&
              (currentUser.id === job.ownerId ||
                currentUser.phone === job.ownerPhone);

            return (
              <div
                key={job.id}
                className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block bg-amber-100 text-amber-900 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">
                      {job.category}
                    </span>
                    <h3 className="text-base font-black text-slate-900 mt-1">
                      {job.title}
                    </h3>
                  </div>

                  <a
                    href={`tel:${job.ownerPhone}`}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold px-3 py-2 rounded-xl shadow shrink-0"
                  >
                    📞 যোগাযোগ
                  </a>
                </div>

                {job.details && (
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {job.details}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <span className="font-bold text-slate-800">
                    💰 দর/বাজেট: {job.budgetOrRate}
                  </span>
                  <span className="font-semibold text-slate-600">
                    মালিক/মহাজন: {job.ownerName} ({job.ownerPhone})
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  📍 {job.villageOrMoholla ? `${job.villageOrMoholla}, ` : ""}
                  {job.ward ? `${job.ward}, ` : ""}
                  {job.unionName ? `${job.unionName}, ` : ""}
                  {job.upazila}, {job.district} ({job.division})
                </p>

                {/* পোস্টের মালিক/মহাজনের জন্য এডিট ও ডিলিট বাটন */}
                {isOwnerOfJob && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(job)}
                      className="bg-sky-100 hover:bg-sky-200 text-sky-900 text-xs font-extrabold px-3 py-1.5 rounded-xl"
                    >
                      ✏️ এডিট করুন
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteJob(job.id)}
                      className="bg-rose-100 hover:bg-rose-200 text-rose-900 text-xs font-extrabold px-3 py-1.5 rounded-xl"
                    >
                      🗑️ কাজ শেষ / ডিলিট করুন
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
          }
        // ==========================================
// ২১. অ্যাকাউন্ট, রেজিস্ট্রেশন, প্রোফাইল ও পেমেন্ট সেকশন
// ==========================================
function AccountSection({
  users,
  setUsers,
  currentUser,
  setCurrentUserId,
  showToast,
  setActiveTab,
    photoURL,
  uploadingPhoto,
  handleProfilePhotoUpload,
}) {
  const [authMode, setAuthMode] = useState("register"); // register | login
  const [loginPhone, setLoginPhone] = useState("");

  // রেজিস্ট্রেশন স্টেট
  const [accountType, setAccountType] = useState("provider"); // owner | provider
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [profession, setProfession] = useState("");
  const [experience, setExperience] = useState("");
  const [shopName, setShopName] = useState("");
  const [shopCategories, setShopCategories] = useState([]);

  // ঠিকানা স্টেট
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [unionName, setUnionName] = useState("");
  const [ward, setWard] = useState("");
  const [villageOrMoholla, setVillageOrMoholla] = useState("");

  // প্রোফাইলে পেমেন্ট জমা দেওয়ার স্টেট
  const [selectedMethod, setSelectedMethod] = useState("বিকাশ");
  const [selectedPlanDays, setSelectedPlanDays] = useState(90);
const [selectedPlanAmount, setSelectedPlanAmount] = useState(50);
  const [senderPhone, setSenderPhone] = useState("");
  const [trxId, setTrxId] = useState("");

  // প্রোফাইল এডিট মোড
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editProfession, setEditProfession] = useState("");
  const [editExperience, setEditExperience] = useState("");
  const [editShopName, setEditShopName] = useState("");
  const [editShopCategories, setEditShopCategories] = useState([]);
  const [editDivision, setEditDivision] = useState("");
  const [editDistrict, setEditDistrict] = useState("");
  const [editUpazila, setEditUpazila] = useState("");
  const [editUnionName, setEditUnionName] = useState("");
  const [editWard, setEditWard] = useState("");
  const [editVillageOrMoholla, setEditVillageOrMoholla] = useState("");

  const hasShopInput =
    shopName.trim().length > 0 || shopCategories.length > 0;
  const hasProfessionInput =
    profession.trim().length > 0 || experience.trim().length > 0;

  const toggleShopCategory = (cat) => {
    setShopCategories((prev) => {
      const next = prev.includes(cat)
        ? prev.filter((item) => item !== cat)
        : [...prev, cat];
      if (next.length > 0 || shopName.trim().length > 0) {
        setProfession("");
        setExperience("");
      }
      return next;
    });
  };

  const handleShopNameChange = (val) => {
    setShopName(val);
    if (val.trim().length > 0 || shopCategories.length > 0) {
      setProfession("");
      setExperience("");
    }
  };

  const handleProfessionChange = (val) => {
    setProfession(val);
    if (val.trim().length > 0 || experience.trim().length > 0) {
      setShopName("");
      setShopCategories([]);
    }
  };

  const handleExperienceChange = (val) => {
    setExperience(val);
    if (val.trim().length > 0 || profession.trim().length > 0) {
      setShopName("");
      setShopCategories([]);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const cleanPhone = loginPhone.trim();
    const found = users.find((u) => u.phone.trim() === cleanPhone);
    if (!found) {
      showToast("এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি।");
      return;
    }
    if (found.isBlocked) {
      showToast("এই অ্যাকাউন্টটি এডমিন কর্তৃক ব্লক করা হয়েছে।");
      return;
    }
    setCurrentUserId(found.id);
    setLoginPhone("");
    showToast(`স্বাগতম, ${found.name}!`);
  };

  const handleRegister = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanPhone) {
      showToast("নাম ও মোবাইল নম্বর অবশ্যই দিন।");
      return;
    }
    if (!division || !district || !upazila || !unionName.trim()) {
      showToast("বিভাগ, জেলা, থানা/উপজেলা ও ইউনিয়ন পূরণ করুন।");
      return;
    }

    let providerCategory = "owner";
    let finalProfession = "";
    let finalExperience = "";
    let finalShopName = "";
    let finalShopCategories = [];

    if (accountType === "provider") {
      const usingShop =
        shopName.trim().length > 0 || shopCategories.length > 0;
      const usingProf =
        profession.trim().length > 0 || experience.trim().length > 0;

      if (!usingShop && !usingProf) {
        showToast(
          "দোকানের নাম/পণ্য অথবা পেশা ও অভিজ্ঞতা—যেকোনো একটি পূরণ করুন।"
        );
        return;
      }

      if (usingShop) {
        if (!shopName.trim() || shopCategories.length === 0) {
          showToast("দোকানের নাম এবং অন্তত একটি নির্মাণ সামগ্রী সিলেক্ট করুন।");
          return;
        }
        providerCategory = "shop";
        finalShopName = shopName.trim();
        finalShopCategories = shopCategories;
      } else {
        if (!profession.trim()) {
          showToast("আপনার পেশা সিলেক্ট করুন।");
          return;
        }
        finalProfession = profession.trim();
        finalExperience = experience.trim();
        providerCategory = MISTRI_PROFESSIONS.includes(finalProfession)
          ? "mistri"
          : "other_provider";
      }
    }

    const existing = users.find((u) => u.phone.trim() === cleanPhone);
    if (existing) {
      showToast("এই মোবাইল নম্বর দিয়ে ইতিমধ্যে অ্যাকাউন্ট রয়েছে। লগইন করুন।");
      return;
    }

    const newUser = {
      id: `u-${Date.now()}`,
      name: cleanName,
      phone: cleanPhone,
      accountType,
      providerCategory,
      profession: finalProfession,
      experience: finalExperience,
      shopName: finalShopName,
      shopCategories: finalShopCategories,
      division,
      district,
      upazila,
      unionName: unionName.trim(),
      ward,
      villageOrMoholla: villageOrMoholla.trim(),
      isApproved: accountType === "owner",
      isBlocked: false,
      paymentStatus: accountType === "owner" ? "free" : "unpaid",
      paidUntil: null,
      createdAt: Date.now(),
            photoURL: photoURL || "",
    };

    setUsers((prev) => [newUser, ...prev]);
    setDoc(doc(db, "users", newUser.id), newUser).catch((err) => {
  console.error("User save error:", err);
});
   
    setCurrentUserId(newUser.id);
    showToast(
      accountType === "owner"
        ? "মালিক/মহাজন অ্যাকাউন্ট তৈরি হয়েছে! এখন কাজের পোস্ট দিতে পারবেন।"
        : "অ্যাকাউন্ট সেভ হয়েছে! পছন্দমতো প্যাকেজ বেছে নিয়ে বিকাশ বা নগদে সেন্ড মানি করে অ্যাপ্রুভাল নিন।"
    );
  };
  const startEditProfile = () => {
    if (!currentUser) return;
    setEditName(currentUser.name || "");
    setEditPhone(currentUser.phone || "");
    setEditProfession(currentUser.profession || "");
    setEditExperience(currentUser.experience || "");
    setEditShopName(currentUser.shopName || "");
    setEditShopCategories(currentUser.shopCategories || []);
    setEditDivision(currentUser.division || "");
    setEditDistrict(currentUser.district || "");
    setEditUpazila(currentUser.upazila || "");
    setEditUnionName(currentUser.unionName || "");
    setEditWard(currentUser.ward || "");
    setEditVillageOrMoholla(currentUser.villageOrMoholla || "");
    setIsEditingProfile(true);
  };

  const handleSaveProfileEdit = (e) => {
    e.preventDefault();
    if (!currentUser) return;

    let updatedCategory = currentUser.providerCategory;
    let finalProf = editProfession.trim();
    let finalExp = editExperience.trim();
    let finalShop = editShopName.trim();
    let finalCats = editShopCategories;

    if (currentUser.accountType === "provider") {
      if (finalShop || finalCats.length > 0) {
        updatedCategory = "shop";
        finalProf = "";
        finalExp = "";
      } else {
        finalShop = "";
        finalCats = [];
        updatedCategory = MISTRI_PROFESSIONS.includes(finalProf)
          ? "mistri"
          : "other_provider";
      }
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              name: editName.trim() || u.name,
              phone: editPhone.trim() || u.phone,
              providerCategory: updatedCategory,
              profession: finalProf,
              experience: finalExp,
              shopName: finalShop,
              shopCategories: finalCats,
              division: editDivision,
              district: editDistrict,
              upazila: editUpazila,
              unionName: editUnionName.trim(),
              ward: editWard,
              villageOrMoholla: editVillageOrMoholla.trim(),
            }
          : u
      )
    );
    updateDoc(doc(db, "users", currentUser.id), {
  name: editName.trim() || currentUser.name,
  phone: editPhone.trim() || currentUser.phone,
  providerCategory: updatedCategory,
  profession: finalProf,
  experience: finalExp,
  shopName: finalShop,
  shopCategories: finalCats,
  division: editDivision,
  district: editDistrict,
  upazila: editUpazila,
  unionName: editUnionName.trim(),
  ward: editWard,
  villageOrMoholla: editVillageOrMoholla.trim(),
}).catch((err) => {
  console.error("Profile update error:", err);
});
    
    setIsEditingProfile(false);
    showToast("প্রোফাইল তথ্য আপডেট করা হয়েছে।");
  };

    const handleSubmitSendMoney = (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const cleanPhone = senderPhone.trim();
    const cleanTrx = trxId.trim().toUpperCase();

    if (!cleanPhone || !cleanTrx) {
      showToast("যে নম্বর থেকে টাকা পাঠিয়েছেন এবং ট্রানজেকশন ID (TrxID) লিখুন।");
      return;
    }

    // ডুপ্লিকেট ট্রানজেকশন ID চেক
    const isDuplicateTrx = users.some(
      (u) =>
        (u.lastTrxId && u.lastTrxId.trim().toUpperCase() === cleanTrx) ||
        (Array.isArray(u.paymentHistory) &&
          u.paymentHistory.some((p) => p.trxId && p.trxId.trim().toUpperCase() === cleanTrx))
    );

    if (isDuplicateTrx) {
      showToast("⚠️ এই ট্রানজেকশন ID (TrxID) ইতিপূর্বে ব্যবহৃত হয়েছে! সঠিক নতুন TrxID দিন।");
      return;
    }

    const submittedAt = Date.now();
const paidAmount = Number(selectedPlanAmount) || getEffectiveFeeAmount(currentUser?.phone || cleanPhone);
const expectedDays = Number(selectedPlanDays) || APP_CONFIG.validityDays;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              paymentMethod: selectedMethod,
              senderPhone: cleanPhone,
              lastTrxId: cleanTrx,
              pendingAmount: paidAmount,
            pendingDays: expectedDays,
              paymentSubmittedAt: submittedAt,
              paymentRejectReason: "",
              paymentStatus: "pending_approval",
            }
          : u
      )
    );
    updateDoc(doc(db, "users", currentUser.id), {
      paymentMethod: selectedMethod,
      senderPhone: cleanPhone,
      lastTrxId: cleanTrx,
      pendingAmount: paidAmount,
      pendingDays: expectedDays,
      paymentSubmittedAt: submittedAt,
      paymentRejectReason: "",
      paymentStatus: "pending_approval",
    }).catch((err) => {
      console.error("Payment update error:", err);
    });
    setSenderPhone("");
    setTrxId("");
    showToast(
      "সেন্ড মানি তথ্য পাঠানো হয়েছে! এডমিন অ্যাপ্রুভাল দিলে অ্যাকাউন্ট কানেক্ট হবে।"
    );
  };

  const openDirectPaymentApp = (method) => {
    setSelectedMethod(method);
    const targetNumber =
      method === "বিকাশ" ? APP_CONFIG.bkashNumber : APP_CONFIG.nagadNumber;

    if (navigator.clipboard && targetNumber) {
      navigator.clipboard.writeText(targetNumber).catch(() => {});
    }

        const activeFee = getEffectiveFeeAmount(
      currentUser?.phone || senderPhone
    );
    const appUrl =
      method === "বিকাশ"
           ? `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.bKash.customerapp;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.bKash.customerapp;end`

        : `nagad://sendmoney?phone=${encodeURIComponent(targetNumber)}&amount=${activeFee}`;

    showToast(
      `${method} নম্বর (${targetNumber}) কপি করা হয়েছে এবং ${method} অ্যাপ ওপেন করা হচ্ছে...`
    );

        setTimeout(() => {
      window.location.href = appUrl;
    }, 2500);

  };

  if (currentUser) {
    const statusInfo = getProviderStatusInfo(currentUser);

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              {currentUser.photoURL && (
  <img
    src={currentUser.photoURL}
    alt={currentUser.name}
    className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500 mb-2"
  />
)}
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-slate-900">
                  {currentUser.name}
                </h2>
                {currentUser.accountType === "provider" && (
                  <span
                    className={`text-xs font-black px-3 py-1 rounded-full ${
                      statusInfo.isConnected
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                        : "bg-rose-100 text-rose-800 border border-rose-300"
                    }`}
                  >
                    {statusInfo.isConnected ? "🟢 কানেক্ট" : "🔴 ডিসকানেক্ট"}
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-slate-600 mt-1">
                মোবাইল: {currentUser.phone} • ধরন:{" "}
                {currentUser.accountType === "owner"
                  ? "মালিক / মহাজন (ফ্রি)"
                  : currentUser.providerCategory === "shop"
                  ? "নির্মাণ সামগ্রী দোকানদার"
                  : currentUser.providerCategory === "mistri"
                  ? "মিস্ত্রি"
                  : "অন্যান্য সার্ভিস প্রোভাইডার"}
              </p>
            </div>

 <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={startEditProfile}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold px-3 py-1.5 rounded-xl"
              >
                ✏️ এডিট
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentUserId("");
                  setIsEditingProfile(false);
                  showToast("লগআউট করা হয়েছে।");
                }}
                className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold px-3 py-1.5 rounded-xl"
              >
                বের হন
              </button>
                                    <button
                        type="button"
                        onClick={async () => {
                          const ok = window.confirm(
                            "আপনি কি নিশ্চিত যে আপনার একাউন্ট ডিলিট করার অনুরোধ পাঠাতে চান? এডমিন যাচাই করে আপনার একাউন্ট ডিলিট করে দেবেন।"
                          );
                          if (!ok) return;
                          try {
                            await addDoc(collection(db, "delete_requests"), {
                              userId: currentUser?.id || "",
                              name: currentUser?.name || "",
                              phone: currentUser?.phone || "",
                              requestedAt: new Date().toISOString(),
                              status: "pending",
                            });
                            showToast("একাউন্ট ডিলিটের অনুরোধ পাঠানো হয়েছে!");
                          } catch (err) {
                            showToast("অনুরোধ পাঠাতে সমস্যা হয়েছে, আবার চেষ্টা করুন।");
                          }
                        }}
                        className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-2 py-1.5 rounded-lg"
                      >
                        🗑️ ডিলিট রিকোয়েস্ট
                      </button>
            </div>
          </div>

          {currentUser.shopName && (
            <div className="bg-sky-50 p-3 rounded-2xl border border-sky-200 space-y-1">
              <p className="text-xs font-black text-sky-900">
                🏪 দোকান: {currentUser.shopName}
              </p>
              <p className="text-[11px] font-bold text-sky-800">
                পণ্যসমূহ: {(currentUser.shopCategories || []).join(", ")}
              </p>
            </div>
          )}

          {currentUser.profession && (
            <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200">
              <p className="text-xs font-black text-emerald-900">
                🛠️ পেশা: {currentUser.profession}
              </p>
              {currentUser.experience && (
                <p className="text-xs font-bold text-emerald-800 mt-0.5">
                  অভিজ্ঞতা: {currentUser.experience}
                </p>
              )}
            </div>
          )}

          <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl">
            📍 {currentUser.villageOrMoholla ? `${currentUser.villageOrMoholla}, ` : ""}
            {currentUser.ward ? `${currentUser.ward}, ` : ""}
            {currentUser.unionName ? `${currentUser.unionName}, ` : ""}
            {currentUser.upazila}, {currentUser.district} ({currentUser.division})
          </p>

          {currentUser.accountType === "provider" && !statusInfo.isConnected && (
            <div className="bg-amber-50 border border-amber-300 text-amber-950 p-3 rounded-2xl text-xs font-bold leading-relaxed">
              ⚠️ আপনার প্রোফাইল বর্তমানে <b>ডিসকানেক্ট</b> অবস্থায় আছে, তথ্য প্রোফাইলে সেভ রয়েছে। <span className="text-sm font-black text-emerald-700">পছন্দমতো প্যাকেজ বেছে নিয়ে বিকাশ বা নগদে সেন্ড মানি করে তথ্য পাঠান;</span>
 এডমিন অ্যাপ্রুভাল দিলে এটি <b>কানেক্ট</b> হয়ে যাবে।
            </div>
          )}
        </div>

        {isEditingProfile && (
          <form
            onSubmit={handleSaveProfileEdit}
            className="bg-white rounded-3xl p-4 shadow-md border-2 border-emerald-500 space-y-3"
          >
            <h3 className="text-sm font-black text-slate-900">
              ✏️ প্রোফাইল তথ্য এডিট করুন
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="আপনার নাম"
                className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
                required
              />
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="মোবাইল নম্বর"
                className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
                required
              />
            </div>

            {currentUser.accountType === "provider" && (
              <>
                {!(editProfession || editExperience.trim()) && (
                  <div className="space-y-2 bg-sky-50/70 p-3 rounded-2xl border border-sky-200">
                    <input
                      type="text"
                      value={editShopName}
                      onChange={(e) => {
                        setEditShopName(e.target.value);
                        if (e.target.value.trim() || editShopCategories.length > 0) {
                          setEditProfession("");
                          setEditExperience("");
                        }
                      }}
                      placeholder="দোকানের নাম (দিলে পেশা/অভিজ্ঞতা বন্ধ হবে)"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {MATERIAL_CATEGORIES.map((cat) => {
                        const active = editShopCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setEditShopCategories((prev) => {
                                const next = prev.includes(cat)
                                  ? prev.filter((x) => x !== cat)
                                  : [...prev, cat];
                                if (next.length > 0 || editShopName.trim()) {
                                  setEditProfession("");
                                  setEditExperience("");
                                }
                                return next;
                              });
                            }}
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                              active
                                ? "bg-sky-700 text-white border-sky-700"
                                : "bg-white text-slate-700 border-slate-300"
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {!(editShopName.trim() || editShopCategories.length > 0) && (
                  <div className="space-y-2 bg-emerald-50/70 p-3 rounded-2xl border border-emerald-200">
                    <select
                      value={editProfession}
                      onChange={(e) => {
                        setEditProfession(e.target.value);
                        if (e.target.value || editExperience.trim()) {
                          setEditShopName("");
                          setEditShopCategories([]);
                        }
                      }}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
                    >
                      <option value="">পেশা সিলেক্ট করুন</option>
                      {ALL_PROVIDER_PROFESSIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={editExperience}
                      onChange={(e) => {
                        setEditExperience(e.target.value);
                        if (e.target.value.trim() || editProfession) {
                          setEditShopName("");
                          setEditShopCategories([]);
                        }
                      }}
                      placeholder="অভিজ্ঞতা (যেমন: ৫ বছর)"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
                    />
                  </div>
                )}
              </>
            )}

            <AddressSelector
              division={editDivision}
              setDivision={setEditDivision}
              district={editDistrict}
              setDistrict={setEditDistrict}
              upazila={editUpazila}
              setUpazila={setEditUpazila}
              unionName={editUnionName}
              setUnionName={setEditUnionName}
              ward={editWard}
              setWard={setEditWard}
              villageOrMoholla={editVillageOrMoholla}
              setVillageOrMoholla={setEditVillageOrMoholla}
            />

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 bg-emerald-700 text-white font-black text-xs py-2.5 rounded-xl"
              >
                আপডেট সেভ করুন
              </button>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="px-4 bg-slate-200 text-slate-800 font-bold text-xs py-2.5 rounded-xl"
              >
                বাতিল
              </button>
            </div>
          </form>
        )}

        {currentUser.accountType === "provider" && (
          <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">
                💳 বিকাশ বা নগদ পেমেন্ট করুন 
              </h3>
              <span className="text-[11px] font-extrabold bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full">
                স্ট্যাটাস: {statusInfo.badgeText}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              নিচের <b>বিকাশ</b> বা <b>নগদ</b> বাটনে চাপ দিলে সরাসরি সংশ্লিষ্ট অ্যাপে যাওয়ার চেষ্টা করবে এবং নম্বর কপি হয়ে যাবে। সেন্ড মানি সম্পন্ন করে নিচে নম্বর ও TrxID দিন:
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openDirectPaymentApp("বিকাশ")}
                className="flex items-center justify-center gap-2 bg-pink-600 hover:bg-pink-700 text-white font-black text-xs py-3 rounded-2xl shadow transition"
              >
                <span className="bg-white text-pink-600 font-black px-2 py-0.5 rounded-md text-[11px]">
                  bKash
                </span>
                <span>বিকাশ অ্যাপ ({APP_CONFIG.bkashNumber})</span>
              </button>

              <button
                type="button"
                onClick={() => openDirectPaymentApp("নগদ")}
                className="flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-black text-xs py-3 rounded-2xl shadow transition"
              >
                <span className="bg-white text-orange-600 font-black px-2 py-0.5 rounded-md text-[11px]">
                  Nagad
                </span>
                <span>নগদ অ্যাপ ({APP_CONFIG.nagadNumber})</span>
              </button>
            </div>

            <form onSubmit={handleSubmitSendMoney} className="space-y-2.5 pt-1">
              {/* প্যাকেজ সিলেকশন বাটন */}
<div className="space-y-1.5">
  <p className="text-xs font-extrabold text-slate-700">প্যাকেজ নির্বাচন করুন:</p>
  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
    {[
      { label: "৩ মাস", days: 90, amount: 50, tag: "" },
      { label: "১ বছর", days: 365, amount: 150, tag: "জনপ্রিয়" },
      { label: "২ বছর", days: 730, amount: 250, tag: "" },
      { label: "৩ বছর", days: 1095, amount: 350, tag: "" },
      { label: "৫ বছর", days: 1825, amount: 500, tag: "সেরা অফার" },
    ].map((pkg) => {
      const isActive = (selectedPlanDays || 90) === pkg.days;
      return (
        <button
          key={pkg.days}
          type="button"
          onClick={() => {
            setSelectedPlanDays(pkg.days);
            setSelectedPlanAmount(pkg.amount);
          }}
          className={`relative p-2 rounded-xl border text-left transition ${
            isActive
              ? "bg-emerald-50 border-emerald-600 text-emerald-950 ring-1 ring-emerald-500"
              : "bg-slate-50 border-slate-200 text-slate-700"
          }`}
        >
          {pkg.tag && (
            <span className="absolute -top-2 right-1 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              {pkg.tag}
            </span>
          )}
          <div className="text-xs font-black">{pkg.label}</div>
          <div className="text-[11px] font-bold text-emerald-700">{pkg.amount} টাকা</div>
        </button>
      );
    })}
  </div>
</div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMethod("বিকাশ")}
                  className={`flex-1 py-2 rounded-xl text-xs font-extrabold border ${
                    selectedMethod === "বিকাশ"
                      ? "bg-pink-50 border-pink-500 text-pink-800"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  বিকাশ সেন্ড মানি
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMethod("নগদ")}
                  className={`flex-1 py-2 rounded-xl text-xs font-extrabold border ${
                    selectedMethod === "নগদ"
                      ? "bg-orange-50 border-orange-500 text-orange-800"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  নগদ সেন্ড মানি
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="tel"
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder={`যে ${selectedMethod} নম্বর থেকে টাকা পাঠিয়েছেন *`}
                  className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
                  required
                />
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="ট্রানজেকশন ID (TrxID) *"
                  className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs py-2.5 rounded-xl shadow"
              >
                সেন্ড মানি সম্পন্ন করেছি (অ্যাপ্রুভালের জন্য পাঠান)
              </button>
            </form>
          </div>
        )}

        {currentUser.accountType === "owner" && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-black text-emerald-950">
                মালিক/মহাজন অ্যাকাউন্ট সম্পূর্ণ ফ্রি
              </p>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                আপনি যেকোনো সময় কাজের পোস্ট দিতে, এডিট করতে ও কাজ শেষে ডিলিট করতে পারবেন।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("jobs")}
              className="bg-emerald-700 text-white text-xs font-extrabold px-3 py-2 rounded-xl shrink-0"
            >
              কাজের পোস্টে যান
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-2 shadow-sm border border-slate-200 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setAuthMode("register")}
          className={`py-2 rounded-xl text-xs font-black ${
            authMode === "register"
              ? "bg-emerald-700 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          নতুন অ্যাকাউন্ট খুলুন
        </button>
        <button
          type="button"
          onClick={() => setAuthMode("login")}
          className={`py-2 rounded-xl text-xs font-black ${
            authMode === "login"
              ? "bg-emerald-700 text-white"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          আগে থেকে অ্যাকাউন্ট আছে (লগইন)
        </button>
      </div>

        <form
          onSubmit={handleLogin}
          className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3"
        >
          <h2 className="text-base font-black text-slate-900">
            অ্যাকাউন্টে লগইন করুন
          </h2>
          <input
            type="tel"
            value={loginPhone}
            onChange={(e) => setLoginPhone(e.target.value)}
            placeholder="আপনার রেজিস্টার্ড মোবাইল নম্বর *"
            className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-xs"
            required
          />
          <button
            type="submit"
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs py-2.5 rounded-xl shadow"
          >
            প্রোফাইলে প্রবেশ করুন
          </button>
        </form>
        <form
          onSubmit={handleRegister}
          className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3.5"
        >
          <h2 className="text-base font-black text-slate-900">
            নির্মাণ-জোন রেজিস্ট্রেশন
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAccountType("provider")}
              className={`p-3 rounded-2xl border text-left transition ${
                accountType === "provider"
                  ? "bg-amber-50 border-amber-600 text-amber-950"
                  : "bg-slate-50 border-slate-200 text-slate-700"
              }`}
            >
              <p className="text-xs font-black">সার্ভিস প্রোভাইডার</p>
              <p className="text-[11px] font-bold text-amber-800 mt-0.5">
                মিস্ত্রি / দোকানদার / অন্যান্য 
              </p>
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountType("owner");
                setProfession("");
                setExperience("");
                setShopName("");
                setShopCategories([]);
              }}
              className={`p-3 rounded-2xl border text-left transition ${
                accountType === "owner"
                  ? "bg-emerald-50 border-emerald-600 text-emerald-950"
                  : "bg-slate-50 border-slate-200 text-slate-700"
              }`}
            >
              <p className="text-xs font-black">মালিক / মহাজন</p>
              <p className="text-[11px] font-bold text-emerald-700 mt-0.5">
                সম্পূর্ণ ফ্রি অ্যাকাউন্ট
              </p>
            </button>
          </div>
{/* প্রোফাইল ছবি আপলোড অংশ */}
<div className="flex flex-col items-center gap-2 my-3">
  <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-blue-500 bg-slate-100 flex items-center justify-center">
    {photoURL ? (
      <img src={photoURL} alt="Profile" className="w-full h-full object-cover" />
    ) : (
      <span className="text-[11px] font-bold text-slate-500">ছবি নেই</span>
    )}
  </div>

  <label className="cursor-pointer bg-blue-600 text-white text-xs font-bold px-4 py-1.5 rounded-lg">
    {uploadingPhoto ? "আপলোড হচ্ছে..." : "প্রোফাইল ছবি দিন"}
    <input
      type="file"
      accept="image/*"
      onChange={handleProfilePhotoUpload}
      className="hidden"
      disabled={uploadingPhoto}
    />
  </label>
</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="আপনার পূর্ণ নাম *"
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
              required
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="মোবাইল নম্বর *"
              className="border border-slate-300 rounded-xl px-3 py-2 text-xs"
              required
            />
          </div>

          {accountType === "provider" && (
            <div className="space-y-3">
              {!hasProfessionInput && (
                <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-3.5 space-y-2.5">
                  <p className="text-xs font-black text-sky-950">
                    🏪 নির্মাণ সামগ্রীর দোকানদার হলে (দোকানের নাম ও পণ্য সিলেক্ট করলে পেশা/অভিজ্ঞতা বন্ধ হবে)
                  </p>
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => handleShopNameChange(e.target.value)}
                    placeholder="দোকানের নাম লিখুন"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
                  />
                  <p className="text-[11px] font-bold text-slate-700">
                    দোকানের পণ্য সিলেক্ট করুন ({shopCategories.length}টি নির্বাচিত):
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-1">
                    {MATERIAL_CATEGORIES.map((cat) => {
                      const active = shopCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleShopCategory(cat)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition ${
                            active
                              ? "bg-sky-700 text-white border-sky-700"
                              : "bg-white text-slate-700 border-slate-300 hover:bg-sky-100"
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {!hasShopInput && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 space-y-2.5">
                  <p className="text-xs font-black text-emerald-950">
                    🛠️ মিস্ত্রি বা অন্যান্য সার্ভিস প্রোভাইডার হলে (পেশা সিলেক্ট করলে দোকান ও পণ্য অপশন বন্ধ হবে)
                  </p>
                  <select
                    value={profession}
                    onChange={(e) => handleProfessionChange(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
                  >
                    <option value="">আপনার পেশা সিলেক্ট করুন</option>
                    <optgroup label="মিস্ত্রিদের তালিকা">
                      {MISTRI_PROFESSIONS.map((prof) => (
                        <option key={prof} value={prof}>
                          {prof}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="অন্যান্য সার্ভিস প্রোভাইডার">
                      {OTHER_SERVICE_PROFESSIONS.map((prof) => (
                        <option key={prof} value={prof}>
                          {prof}
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  <input
                    type="text"
                    value={experience}
                    onChange={(e) => handleExperienceChange(e.target.value)}
                    placeholder="অভিজ্ঞতা (যেমন: ৫ বছর)"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
                  />
                </div>
              )}
            </div>
          )}

          <AddressSelector
            division={division}
            setDivision={setDivision}
            district={district}
            setDistrict={setDistrict}
            upazila={upazila}
            setUpazila={setUpazila}
            unionName={unionName}
            setUnionName={setUnionName}
            ward={ward}
            setWard={setWard}
            villageOrMoholla={villageOrMoholla}
            setVillageOrMoholla={setVillageOrMoholla}
          />

          <button
            type="submit"
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs py-3 rounded-xl shadow"
          >
            রেজিস্ট্রেশন সম্পন্ন করুন
          </button>
        </form>
    </div>
  );
                      }
            // ==========================================
// ২২. এডমিন প্যানেল (সর্টেড তালিকা + অ্যাপ্রুভাল, ব্লক ও ডিলিট)
// ==========================================
function AdminSection({
  users,
  setUsers,
  jobs,
  setJobs,
  sortedProviders,
  ownerUsers,
  showToast,
  adminPinFromDb,
}) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [adminView, setAdminView] = useState("providers"); // providers | owners | jobs
  const [adminSearch, setAdminSearch] = useState("");
  const [showPaymentHistory, setShowPaymentHistory] = useState(false);

  const nowTs = Date.now();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayStartTs = todayStart.getTime();

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthStartTs = monthStart.getTime();

  const allApprovedPayments = users.flatMap((u) => {
    if (Array.isArray(u.paymentHistory) && u.paymentHistory.length > 0) {
      return u.paymentHistory.filter((p) => p.status === "approved");
    }
    if (u.isApproved && u.accountType !== "owner" && u.paymentStatus === "paid") {
      return [
        {
          id: "legacy_" + u.id,
          userId: u.id,
          userName: u.name || "",
          shopName: u.shopName || "",
          profession: u.profession || "",
          phone: u.phone || "",
          senderPhone: u.senderPhone || "",
          paymentMethod: u.paymentMethod || "বিকাশ/নগদ",
          trxId: u.lastTrxId || "",
          amount: isFreeForeverPhone(u.phone || u.senderPhone) ? 0 : Number(u.lastApprovedAmount ?? getEffectiveFeeAmount(u.phone || u.senderPhone)),
          status: "approved",
          approvedAt: Number(u.lastApprovedAt || u.paidUntil || nowTs),
        },
      ];
    }
    return [];
  });

  const totalApprovedIncome = allApprovedPayments.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  const todayApprovedIncome = allApprovedPayments
    .filter((item) => Number(item.approvedAt || 0) >= todayStartTs)
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const monthApprovedIncome = allApprovedPayments
    .filter((item) => Number(item.approvedAt || 0) >= monthStartTs)
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const pendingUsersList = users.filter(
    (u) => u.accountType !== "owner" && u.paymentStatus === "pending_approval"
  );

  const totalPendingAmount = pendingUsersList.reduce(
    (sum, u) => sum + (isFreeForeverPhone(u.phone || u.senderPhone) ? 0 : Number(u.pendingAmount ?? getEffectiveFeeAmount(u.phone || u.senderPhone))),
    0
  );

  const providerOnlyUsers = users.filter((u) => u.accountType !== "owner");
  const activePaidCount = providerOnlyUsers.filter((u) => {
    const st = getProviderStatusInfo(u);
    return st.code === "active_paid";
  }).length;
  const expiredCount = providerOnlyUsers.filter((u) => {
    const st = getProviderStatusInfo(u);
    return st.code === "expired";
  }).length;
                                      
  const handleAdminAuth = (e) => {
    e.preventDefault();
    if (
      phoneInput.trim() === APP_CONFIG.adminPhone.trim() &&
      pinInput.trim() === String(adminPinFromDb || "").trim()
    ) {
      setIsUnlocked(true);
      showToast("এডমিন প্যানেলে স্বাগতম!");
    } else {
      showToast("সঠিক এডমিন নম্বর ও পিন দিন।");
    }
  };

  // সেন্ড মানি করা ইউজারকে ৯০ দিনের জন্য অ্যাপ্রুভাল দেওয়া
    // সেন্ড মানি করা ইউজারকে মেয়াদসহ অ্যাপ্রুভাল দেওয়া ও পেমেন্ট হিস্ট্রিতে যোগ করা
  const handleApproveUser = (userId) => {
      const approvedAt = Date.now();
    const targetUser = users.find((u) => u.id === userId);
    const isTargetFree = isFreeForeverPhone(targetUser?.phone || targetUser?.senderPhone);
    const newPaidUntil = isTargetFree
      ? Date.now() + 36500 * DAY_MS
    : Date.now() + (Number(targetUser?.pendingDays) || APP_CONFIG.validityDays) * DAY_MS;
    const earnedAmount = isTargetFree ? 0 : Number(targetUser?.pendingAmount || APP_CONFIG.feeAmount) || 50;
    const historyEntry = {
      id: "pay_" + approvedAt + "_" + userId,
      userId: userId,
      userName: targetUser?.name || "",
      shopName: targetUser?.shopName || "",
      profession: targetUser?.profession || "",
      accountType: targetUser?.accountType || "",
      phone: targetUser?.phone || "",
      senderPhone: targetUser?.senderPhone || "",
      paymentMethod: targetUser?.paymentMethod || "বিকাশ",
      trxId: targetUser?.lastTrxId || "",
      amount: earnedAmount,
      status: "approved",
      approvedAt: approvedAt,
      paidUntil: newPaidUntil,
    };

    const updatedHistory = [
      ...(Array.isArray(targetUser?.paymentHistory) ? targetUser.paymentHistory : []),
      historyEntry,
    ];

    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              isApproved: true,
              isBlocked: false,
              paymentStatus: "paid",
              paidUntil: newPaidUntil,
              lastApprovedAmount: earnedAmount,
              lastApprovedAt: approvedAt,
              pendingAmount: 0,
              paymentRejectReason: "",
              paymentHistory: updatedHistory,
            }
          : u
      )
    );

    updateDoc(doc(db, "users", userId), {
      isApproved: true,
      isBlocked: false,
      paymentStatus: "paid",
      paidUntil: newPaidUntil,
      lastApprovedAmount: earnedAmount,
      lastApprovedAt: approvedAt,
      pendingAmount: 0,
      paymentRejectReason: "",
      paymentHistory: updatedHistory,
    }).catch((err) => {
      console.error("Approve user error:", err);
    });

    showToast(
      `অ্যাপ্রুভাল দেওয়া হয়েছে (${earnedAmount} টাকা যুক্ত হয়েছে) এবং ${APP_CONFIG.validityDays} দিনের মেয়াদ সক্রিয় করা হয়েছে।`
    );
  };

  // ভুল বা অসম্পূর্ণ পেমেন্ট রিকোয়েস্ট রিজেক্ট করা
  const handleRejectUser = (userId) => {
    const reason = "সঠিক ট্রানজেকশন ID বা পেমেন্ট তথ্য পাওয়া যায়নি।";
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              paymentStatus: "rejected",
              paymentRejectReason: reason,
              pendingAmount: 0,
            }
          : u
      )
    );

    updateDoc(doc(db, "users", userId), {
      paymentStatus: "rejected",
      paymentRejectReason: reason,
      pendingAmount: 0,
    }).catch((err) => {
      console.error("Reject user error:", err);
    });

    showToast("পেমেন্ট রিকোয়েস্ট রিজেক্ট করা হয়েছে।");
  };

  // ইউজার ব্লক / আনব্লক করা
  const handleToggleBlockUser = (userId) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, isBlocked: !u.isBlocked } : u
      )
    );
    const targetUser = users.find((u) => u.id === userId);
if (targetUser) {
  updateDoc(doc(db, "users", userId), {
    isBlocked: !targetUser.isBlocked,
  }).catch((err) => {
    console.error("Block toggle error:", err);
  });
}
    showToast("ইউজার ব্লক স্ট্যাটাস পরিবর্তন করা হয়েছে।");
  };

  // ইউজার স্থায়ীভাবে ডিলিট করা
  const handleDeleteUser = (userId) => {
    if (!window.confirm("আপনি কি নিশ্চিত যে এই অ্যাকাউন্টটি স্থায়ীভাবে ডিলিট করতে চান?")) return;
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    deleteDoc(doc(db, "users", userId)).catch((err) => {
  console.error("Delete user error:", err);
});
   
    showToast("অ্যাকাউন্ট ডিলিট করা হয়েছে।");
  };
  // ডিলিট রিকোয়েস্ট লিস্ট লোড করা
  const [deleteRequests, setDeleteRequests] = useState([]);

  useEffect(() => {
    const loadDeleteRequests = async () => {
      try {
        const snap = await getDocs(collection(db, "delete_requests"));
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.requestedAt || "").localeCompare(a.requestedAt || ""));
        setDeleteRequests(list);
      } catch (err) {
        console.error("Load delete requests error:", err);
      }
    };
    loadDeleteRequests();
  }, []);

  const handleRemoveDeleteRequest = async (reqId) => {
    try {
      await deleteDoc(doc(db, "delete_requests", reqId));
      setDeleteRequests((prev) => prev.filter((r) => r.id !== reqId));
      showToast("রিকোয়েস্ট মুছে ফেলা হয়েছে।");
    } catch (err) {
      showToast("রিকোয়েস্ট মুছতে সমস্যা হয়েছে।");
    }
  };
  if (!isUnlocked) {
    return (
      <form
        onSubmit={handleAdminAuth}
        className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200 max-w-md mx-auto space-y-3"
      >
        <h2 className="text-base font-black text-slate-900">
          🔐 এডমিন লগইন
        </h2>
        <p className="text-xs text-slate-500">
          কনফিগারেশনে নির্ধারিত এডমিন মোবাইল নম্বর ও পিন দিয়ে প্রবেশ করুন।
        </p>
        <input
          type="tel"
          value={phoneInput}
          onChange={(e) => setPhoneInput(e.target.value)}
          placeholder="এডমিন মোবাইল নম্বর *"
          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
          required
        />
        <input
          type="password"
          value={pinInput}
          onChange={(e) => setPinInput(e.target.value)}
          placeholder="এডমিন পিন *"
          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
          required
        />
        <button
          type="submit"
          className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black text-xs py-2.5 rounded-xl"
        >
          এডমিন প্যানেলে প্রবেশ করুন
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-emerald-700 to-teal-600
 text-white rounded-3xl p-4 shadow-md flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-black">🛡️ এডমিন কন্ট্রোল প্যানেল</h2>
        </div>
        <button
          type="button"
          onClick={() => setIsUnlocked(false)}
          className="bg-white/15 hover:bg-white/25 text-xs font-bold px-3 py-1.5 rounded-xl"
        >
          লক করুন
        </button>
      </div>
                    {/* আয় ও সামারি ড্যাশবোর্ড */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
                  <p className="text-[11px] font-bold text-emerald-800">মোট আয় (Approved)</p>
                  <p className="text-lg font-black text-emerald-950">{totalApprovedIncome} টাকা</p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
                  <p className="text-[11px] font-bold text-amber-800">অপেক্ষমাণ (Pending)</p>
                  <p className="text-lg font-black text-amber-950">{totalPendingAmount} টাকা</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-2.5">
                  <p className="text-[11px] font-bold text-slate-600">আজকের আয়</p>
                  <p className="text-sm font-black text-slate-900">{todayApprovedIncome} টাকা</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-2.5">
                  <p className="text-[11px] font-bold text-slate-600">এই মাসের আয়</p>
                  <p className="text-sm font-black text-slate-900">{monthApprovedIncome} টাকা</p>
                </div>
              </div>

              {/* কুইক স্ট্যাটাস সামারি */}
              <div className="grid grid-cols-4 gap-1.5 text-center">
                <div className="bg-white border border-slate-200 rounded-xl p-2">
                  <p className="text-xs font-black text-slate-900">{providerOnlyUsers.length}</p>
                  <p className="text-[10px] text-slate-500 font-bold">মোট প্রোভাইডার</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-2">
                  <p className="text-xs font-black text-emerald-700">{activePaidCount}</p>
                  <p className="text-[10px] text-slate-500 font-bold">সক্রিয়</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-2">
                  <p className="text-xs font-black text-amber-700">{pendingUsersList.length}</p>
                  <p className="text-[10px] text-slate-500 font-bold">অপেক্ষমাণ</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-2">
                  <p className="text-xs font-black text-rose-700">{expiredCount}</p>
                  <p className="text-[10px] text-slate-500 font-bold">মেয়াদ শেষ</p>
                </div>
              </div>

              {/* সার্চ ও পেমেন্ট হিস্ট্রি টগল */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="নাম, দোকান বা ফোন নম্বর দিয়ে খুঁজুন..."
                  className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                />
                <button
                  type="button"
                  onClick={() => setShowPaymentHistory((prev) => !prev)}
                  className="bg-slate-900 text-white text-xs font-black px-3 py-2 rounded-xl shrink-0"
                >
                  {showPaymentHistory ? "লিস্ট দেখুন" : `হিস্ট্রি (${allApprovedPayments.length})`}
                </button>
              </div>

              {/* পেমেন্ট হিস্ট্রি / লেনদেনের তালিকা */}
              {showPaymentHistory && (
                <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-slate-900">
                    অনুমোদিত লেনদেনের ইতিহাস (মোট: {totalApprovedIncome} টাকা)
                  </p>
                  {allApprovedPayments.length === 0 ? (
                    <p className="text-xs text-slate-500">এখনো কোনো অনুমোদিত পেমেন্ট নেই।</p>
                  ) : (
                    allApprovedPayments
                      .slice()
                      .reverse()
                      .map((pay) => (
                        <div
                          key={pay.id}
                          className="border-t border-slate-100 pt-2 text-xs flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-black text-slate-900">
                              {pay.shopName || pay.userName || "প্রোভাইডার"} ({pay.amount} টাকা)
                            </p>
                            <p className="text-[11px] text-slate-600">
                              {pay.paymentMethod} • প্রেরক: {pay.senderPhone || "-"} • TrxID: {pay.trxId || "-"}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-slate-500 shrink-0">
                            {new Date(Number(pay.approvedAt || nowTs)).toLocaleDateString("bn-BD")}
                          </span>
                        </div>
                      ))
                  )}
                </div>
              )}
                            

      {/* এডমিন সাব-ট্যাব */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setAdminView("providers")}
          className={`py-2 rounded-xl text-xs font-black border ${
            adminView === "providers"
              ? "bg-emerald-700 text-white border-emerald-700"
              : "bg-white text-slate-700 border-slate-200"
          }`}
        >
          প্রোভাইডার ({sortedProviders.length})
        </button>
        <button
          type="button"
          onClick={() => setAdminView("owners")}
          className={`py-2 rounded-xl text-xs font-black border ${
            adminView === "owners"
              ? "bg-emerald-700 text-white border-emerald-700"
              : "bg-white text-slate-700 border-slate-200"
          }`}
        >
          মালিক/মহাজন ({ownerUsers.length})
        </button>
        <button
          type="button"
          onClick={() => setAdminView("jobs")}
          className={`py-2 rounded-xl text-xs font-black border ${
            adminView === "jobs"
              ? "bg-emerald-700 text-white border-emerald-700"
              : "bg-white text-slate-700 border-slate-200"
          }`}
        >
          কাজের পোস্ট ({jobs.length})
        </button>
      </div>

      {/* সর্টেড সার্ভিস প্রোভাইডার তালিকা (অ্যাপ্রুভাল বাটন, ব্লক ও ডিলিট — কোনো মেয়াদ চালু/বন্ধ টগল নেই) */}
      {adminView === "providers" && (
        <div className="space-y-3">
                        {sortedProviders
                .filter(({ user }) => {
                  const q = adminSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    (user.name && user.name.toLowerCase().includes(q)) ||
                    (user.shopName && user.shopName.toLowerCase().includes(q)) ||
                    (user.phone && user.phone.toLowerCase().includes(q)) ||
                    (user.lastTrxId && user.lastTrxId.toLowerCase().includes(q))
                  );
                })
                .map(({ user, status }) => (
            <div
              key={user.id}
              className={`bg-white rounded-2xl p-4 shadow-sm border space-y-2.5 ${
                status.code === "pending_approval"
                  ? "border-amber-500 ring-2 ring-amber-200"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-block text-[11px] font-black px-2.5 py-0.5 rounded-full ${
                      status.code === "pending_approval"
                        ? "bg-amber-400 text-slate-950"
                        : status.code === "active_paid"
                        ? "bg-emerald-100 text-emerald-800"
                        : status.code === "expired"
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-200 text-slate-800"
                    }`}
                  >
                    {status.badgeText}
                  </span>
                  <h3 className="text-sm font-black text-slate-900 mt-1">
                    {user.shopName ? `${user.shopName} (${user.name})` : user.name}
                  </h3>
                  <p className="text-xs text-slate-600 font-semibold">
                    📞 {user.phone} •{" "}
                    {user.shopName
                      ? `দোকান (${(user.shopCategories || []).length} পণ্য)`
                      : user.profession}
                  </p>
                </div>
              </div>

              {/* সেন্ড মানি তথ্য থাকলে দেখানো */}
              {(user.lastTrxId || user.senderPhone) && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-950 font-bold">
                  পেমেন্ট মাধ্যম: {user.paymentMethod || "বিকাশ/নগদ"} • প্রেরক:{" "}
                  {user.senderPhone || "-"} • TrxID: {user.lastTrxId || "-"}
                </div>
              )}

              <p className="text-[11px] text-slate-500">
                📍 {user.upazila}, {user.district} ({user.division})
              </p>

              {/* বাটনসমূহ: শুধু টাকা পাঠানো/অ্যাপ্রুভাল প্রয়োজন হলে অ্যাপ্রুভাল বাটন + ব্লক + ডিলিট */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                {user.paymentStatus === "pending_approval" && (
                  <button
                    type="button"
                    onClick={() => handleApproveUser(user.id)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-3.5 py-1.5 rounded-xl shadow"
                  >
                    ✅ অ্যাপ্রুভাল দিন (৯০ দিন)
                  </button>
                )}
                                    {user.paymentStatus === "pending_approval" && (
                      <button
                        type="button"
                        onClick={() => handleRejectUser(user.id)}
                        className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-black px-3 py-1.5 rounded-xl"
                      >
                        ✕ রিজেক্ট
                      </button>
                    )}

                <button
                  type="button"
                  onClick={() => handleToggleBlockUser(user.id)}
                  className={`text-xs font-extrabold px-3 py-1.5 rounded-xl ${
                    user.isBlocked
                      ? "bg-amber-100 text-amber-900"
                      : "bg-slate-200 hover:bg-slate-300 text-slate-800"
                  }`}
                >
                  {user.isBlocked ? "আনব্লক করুন" : "🚫 ব্লক"}
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteUser(user.id)}
                  className="bg-rose-100 hover:bg-rose-200 text-rose-900 text-xs font-extrabold px-3 py-1.5 rounded-xl"
                >
                  🗑️ ডিলিট
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
            {/* একাউন্ট ডিলিট রিকোয়েস্ট তালিকা */}
            <div className="bg-white rounded-2xl p-4 border border-rose-200 shadow-sm mt-6 space-y-3">
              <h3 className="text-sm font-extrabold text-rose-700">
                🗑️ একাউন্ট ডিলিট রিকোয়েস্ট ({deleteRequests.length})
              </h3>
              {deleteRequests.length === 0 ? (
                <p className="text-xs text-slate-500">কোনো ডিলিট রিকোয়েস্ট নেই।</p>
              ) : (
                <div className="space-y-2">
                  {deleteRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-2 bg-rose-50 border border-rose-100 rounded-xl p-2.5"
                    >
                      <div className="text-xs text-slate-800 space-y-0.5">
                        <p className="font-bold">{req.name || "নাম নেই"}</p>
                        <p className="text-[11px] text-slate-600">
                          মোবাইল: {req.phone || "নেই"}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {req.requestedAt ? new Date(req.requestedAt).toLocaleString("bn-BD") : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveDeleteRequest(req.id)}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold px-2.5 py-1.5 rounded-lg"
                      >
                        সম্পন্ন / মুছুন
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
      {/* মালিক / মহাজন তালিকা */}
      {adminView === "owners" && (
        <div className="space-y-2.5">
          {ownerUsers.map((ow) => (
            <div
              key={ow.id}
              className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-black text-slate-900">{ow.name}</p>
                <p className="text-xs text-slate-600">
                  📞 {ow.phone} • 📍 {ow.upazila}, {ow.district}
                </p>
              </div>
              <div className="flex items-center gap-2">
  <button
    type="button"
    onClick={() => handleToggleBlockUser(ow.id)}
    className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition ${
      ow.isBlocked
        ? "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200"
        : "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200"
    }`}
  >
    {ow.isBlocked ? "আনব্লক" : "ব্লক"}
  </button>
              <button
                type="button"
                onClick={() => handleDeleteUser(ow.id)}
                className="bg-rose-100 text-rose-800 text-xs font-bold px-3 py-1.5 rounded-xl"
              >
                🗑️ ডিলিট
              </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* কাজের পোস্ট ব্যবস্থাপনা */}
      {adminView === "jobs" && (
        <div className="space-y-2.5">
          {jobs.map((j) => (
            <div
              key={j.id}
              className="bg-white rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-black text-slate-900">{j.title}</p>
                <p className="text-xs text-slate-600">
                  মালিক: {j.ownerName} ({j.ownerPhone}) • 📍 {j.upazila}, {j.district}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setJobs((prev) => prev.filter((item) => item.id !== j.id));
                  deleteDoc(doc(db, "jobs", j.id)).catch((err) => {
  console.error("Admin job delete error:", err);
});
                  showToast("কাজের পোস্ট ডিলিট করা হয়েছে।");
                }}
                className="bg-rose-100 text-rose-800 text-xs font-bold px-3 py-1.5 rounded-xl shrink-0"
              >
                🗑️ ডিলিট
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
            }
          
