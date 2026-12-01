import React, { useState, useEffect, useMemo } from "react";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyBLA-ck7ce4numJWmGDzIn4F2wJWBApSiI",
  authDomain: "nirman-zone.firebaseapp.com",
  projectId: "nirman-zone",
  storageBucket: "nirman-zone.firebasestorage.app",
  messagingSenderId: "964321389020",
  appId: "1:964321389020:web:b0c206a4cb41bda16bc710",
  measurementId: "G-522NXCD67F",
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

const DEFAULT_ADMIN_PHONE = "01920098340";
const SPECIAL_FREE_PROVIDER_PHONE = "01944121530";
const SPECIAL_FREE_PROVIDER_PROFESSION = "গ্রিল মিস্ত্রি";

const DEFAULT_SETTINGS = {
  bkashNumber: "01944121530",
  nagadNumber: "01944121530",
  subscriptionFee: 50,
  subscriptionDays: 90,
  adminPhone: DEFAULT_ADMIN_PHONE,
  adminEmailOrContact: "01920098340",
};

const SERVICE_PROVIDER_PROFESSIONS = [
  "রাজমিস্ত্রি",
  "গ্রিল মিস্ত্রি (ইঞ্জিনিয়ারিং ওয়ার্কশপ)",
  "ইলেকট্রিক মিস্ত্রি",
  "প্লাম্বার",
  "রংমিস্ত্রি",
  "টাইলস মিস্ত্রি",
  "কাঠমিস্ত্রি",
  "স্যানিটারি মিস্ত্রি",
  "শ্রমিক",
  "ঠিকাদার",
  "সাব-কন্ট্রাক্টর",
  "ইঞ্জিনিয়ার",
  "আর্কিটেক্ট",
  "ইন্টেরিয়র ডিজাইনার",
  "থাই গ্লাস মিস্ত্রি",
  "অ্যালুমিনিয়াম মিস্ত্রি",
  "ফর্মা সরবরাহকারী ঠিকাদার",
  "সোলার প্যানেল সেটিং ঠিকাদারি",
  "ডেকোরেশন ও ডেকোরেটর ঠিকাদারি",
  "ডিপ টিউবওয়েল স্থাপন মিস্ত্রি",
  "মেটাল লেজার কাটিং",
  "কাঠের লেজার কাটিং",
  "ইট ভাঙার মেশিন",
  "পাইলিং ও বোরিং (গাব গাছের পাইলিং ও বোরিং সহ)"
];

const JOB_CATEGORIES = [
  "বাড়ি নির্মাণ",
  "গ্রিল তৈরি ও মেরামত",
  "গেট তৈরি",
  "সিঁড়ি তৈরি",
  "ছাদ ঢালাই কাজ",
  "টাইলস লাগানো",
  "রং করার কাজ",
  "ইট ভাঙার কাজ",
  "ইন্টেরিয়র ডেকোরেশন কাজ",
  "ডেকোরেশন ও ডেকোরেটর",
  "প্লানিং ও নকশা কাজ",
  "পানির লাইন ও পাম্প",
  "কাজের ঠিকাদারি",
  "অন্যান্য (নিজের মতো লিখুন)"
];

const MATERIAL_CATEGORIES = [
  "রড",
  "সিমেন্ট",
  "বালু",
  "ইট",
  "পাথর",
  "টাইলস",
  "থাই গ্লাস",
  "অ্যালুমিনিয়াম",
  "GI পাইপ",
  "GI বক্স",
  "GI প্লেন সিট",
  "GI পাতি",
  "MS পাইপ",
  "MS বক্স",
  "MS অ্যাঙ্গেল",
  "MS প্লেট",
  "MS বার",
  "MS ফ্ল্যাট বার",
  "MS পাতি",
  "SS পাইপ",
  "SS বক্স: (ও যাবতীয় মালামাল)",
  "SS পাতি",
  "SS প্লেন সিট",
  "ইট ভাঙার মেশিন",
  "হার্ডওয়্যার ও হার্ডওয়্যার সামগ্রী",
  "হার্ডওয়্যার ১: (রং ও রঙের যাবতীয় মালামাল)",
  "হার্ডওয়্যার ২: (কৃষি যন্ত্রপাতি ও যাবতীয় মালামাল)",
  "হার্ডওয়্যার ৩: (ওয়েল্ডিং মেশিন, গ্রাইন্ডিং মেশিন, কাটার মেশিন ও যাবতীয় মালামাল)",
  "হার্ডওয়্যার ৪: (NC রং ও NC রং এর যাবতীয় মালামাল)",
  "ইলেকট্রনিক্স দোকান ও শোরুম: (টিভি, ফ্রিজ, এসি, ল্যাপটপ, ওয়াশিং মেশিন, ওভেন ইত্যাদি)",
  "ইলেকট্রিক দোকান: (তার, সুইচ, সকেট, সার্কিট ব্রেকার, হোল্ডার, বাল্ব, ফ্যান ইত্যাদি)"
];

const WARD_OPTIONS = Array.from(
  { length: 54 },
  (_, index) => `ওয়ার্ড নং - ${index + 1}`
);
  const BANGLADESH_LOCATIONS = {
  "ঢাকা": {
    "ঢাকা": ["ধামরাই", "দোহার", "কেরানীগঞ্জ", "নবাবগঞ্জ", "সাভার", "তেজগাঁও সার্কেল / ঢাকা মহানগর"],
    "ফরিদপুর": ["ফরিদপুর সদর", "আলফাডাঙ্গা", "ভাঙ্গা", "বোয়ালমারী", "চরভদ্রাসন", "মধুখালী", "নগরকান্দা", "সদরপুর", "শালথা"],
    "গাজীপুর": ["গাজীপুর সদর", "কালিয়াকৈর", "কালীগঞ্জ", "কাপাসিয়া", "শ্রীপুর"],
    "গোপালগঞ্জ": ["গোপালগঞ্জ সদর", "কাশিয়ানী", "কোটালীপাড়া", "মুকসুদপুর", "টুঙ্গিপাড়া"],
    "কিশোরগঞ্জ": ["কিশোরগঞ্জ সদর", "অষ্টগ্রাম", "বাজিতপুর", "ভৈরব", "হোসেনপুর", "ইটনা", "করিমগঞ্জ", "কটিয়াদী", "কুলিয়ারচর", "মিঠামইন", "নিকলী", "পাকুন্দিয়া", "তাড়াইল"],
    "মাদারীপুর": ["মাদারীপুর সদর", "কালকিনি", "রাজৈর", "শিবচর", "ডাসার"],
    "মানিকগঞ্জ": ["মানিকগঞ্জ সদর", "দৌলতপুর", "ঘিওর", "হরিরামপুর", "সাটুরিয়া", "শিবালয়", "সিংগাইর"],
    "মুন্সিগঞ্জ": ["মুন্সিগঞ্জ সদর", "গজারিয়া", "লৌহজং", "সিরাজদিখান", "শ্রীনগর", "টঙ্গিবাড়ী"],
    "নারায়ণগঞ্জ": ["নারায়ণগঞ্জ সদর", "আড়াইহাজার", "বন্দর", "রূপগঞ্জ", "সোনারগাঁও"],
    "নরসিংদী": ["নরসিংদী সদর", "বেলাবো", "মনোহরদী", "পলাশ", "রায়পুরা", "শিবপুর"],
    "রাজবাড়ী": ["রাজবাড়ী সদর", "বালিয়াকান্দি", "গোয়ালন্দ", "কালুখালী", "পাংশা"],
    "শরীয়তপুর": ["শরীয়তপুর সদর", "ভেদরগঞ্জ", "ডামুড্যা", "গোসাইরহাট", "নড়িয়া", "জাজিরা"],
    "টাঙ্গাইল": ["টাঙ্গাইল সদর", "বাসাইল", "ভূঞাপুর", "দেলদুয়ার", "ঘাটাইল", "গোপালপুর", "কালিহাতী", "মধুপুর", "মির্জাপুর", "নাগরপুর", "সখীপুর", "ধনবাড়ী"],
  },
  "চট্টগ্রাম": {
    "চট্টগ্রাম": ["আনোয়ারা", "বাঁশখালী", "বোয়ালখালী", "চন্দনাইশ", "ফটিকছড়ি", "হাটহাজারী উত্তর", "লোহাগাড়া", "মীরসরাই", "পটিয়া", "রাঙ্গুনিয়া", "রাউজান", "সন্দ্বীপ", "সাতকানিয়া", "সীতাকুণ্ড"],
    "কক্সবাজার": ["কক্সবাজার সদর", "চকরিয়া", "কুতুবদিয়া", "মহেশখালী", "পেকুয়া", "রামু", "টেকনাফ", "উখিয়া"],
    "কুমিল্লা": ["কুমিল্লা সদর", "কুমিল্লা সদর দক্ষিণ", "বরুড়া", "ব্রাহ্মণপাড়া", "বুড়িচং", "চান্দিনা", "চৌদ্দগ্রাম", "দাউদকান্দি", "দেবিদ্বার", "হোমনা", "লাঙ্গলকোট", "মেঘনা", "মনোহরগঞ্জ", "মুরাদনগর", "নাঙ্গলকোট", "তিতাস"],
    "ব্রাহ্মণবাড়িয়া": ["ব্রাহ্মণবাড়িয়া সদর", "আখাউড়া", "আশুগঞ্জ", "বাঞ্ছারামপুর", "বিজয়নগর", "কসবা", "নবীনগর", "নাসিরনগর", "সরাইল"],
    "চাঁদপুর": ["চাঁদপুর সদর", "ফরিদগঞ্জ", "হাইমচর", "হাজীগঞ্জ", "কচুয়া", "মতলব দক্ষিণ", "মতলব উত্তর", "শাহরাস্তি"],
    "ফেনী": ["ফেনী সদর", "ছাগলনাইয়া", "দাগনভূঞা", "ফুলগাজী", "পরশুরাম", "সোনাগাজী"],
    "লক্ষ্মীপুর": ["লক্ষ্মীপুর সদর", "কমলনগর", "রায়পুর", "রামগঞ্জ", "রামগতি"],
    "নোয়াখালী": ["নোয়াখালী সদর", "বেগমগঞ্জ", "চাটখিল", "কোম্পানীগঞ্জ", "হাতিয়া", "কবিরহাট", "সেনবাগ", "সোনাইমুড়ী", "সুবর্ণচর"],
    "বান্দরবান": ["বান্দরবান সদর", "আলিকদম", "লামা", "নাইক্ষ্যংছড়ি", "রোয়াংছড়ি", "রুমা", "থানচি"],
    "খাগড়াছড়ি": ["খাগড়াছড়ি সদর", "দীঘিনালা", "লক্ষ্মীছড়ি", "মহালছড়ি", "মানিকছড়ি", "মাটিরাঙ্গা", "পানছড়ি", "রামগড়", "গুইমারা"],
    "রাঙ্গামাটি": ["রাঙ্গামাটি সদর", "বাঘাইছড়ি", "বরকল", "বেলাইছড়ি", "বিলাইছড়ি", "জুরাছড়ি", "কাপ্তাই", "কাউখালী", "লংগদু", "নানিয়ারচর", "রাজস্থলী"],
  },
  "খুলনা": {
    "খুলনা": ["বটিয়াঘাটা", "দাকোপ", "দিঘলিয়া", "ডুমুরিয়া", "কয়রা", "পাইকগাছা", "ফুলতলা", "রূপসা", "তেরখাদা", "খুলনা মহানগর"],
    "বাগেরহাট": ["বাগেরহাট সদর", "চিতলমারী", "ফকিরহাট", "কচুয়া", "মোল্লাহাট", "মোংলা", "মোড়েলগঞ্জ", "রামপাল", "শরণখোলা"],
    "যশোর": ["যশোর সদর", "অভয়নগর", "বাঘারপাড়া", "চৌগাছা", "ঝিকরগাছা", "কেশবপুর", "মণিরামপুর", "শার্শা"],
    "ঝিনাইদহ": ["ঝিনাইদহ সদর", "হরিণাকুণ্ডু", "কালীগঞ্জ", "কোটচাঁদপুর", "মহেশপুর", "শৈলকুপা"],
    "কুষ্টিয়া": ["কুষ্টিয়া সদর", "ভেড়ামারা", "দৌলতপুর", "খোকসা", "কুমারখালী", "মিরপুর"],
    "মাগুরা": ["মাগুরা সদর", "মহম্মদপুর", "শালিখা", "শ্রীপুর"],
    "মেহেরপুর": ["মেহেরপুর সদর", "গাংনী", "মুজিবনগর"],
    "নড়াইল": ["নড়াইল সদর", "কালিয়া", "লোহাগড়া"],
    "সাতক্ষীরা": ["সাতক্ষীরা সদর", "আশাশুনি", "দেবহাটা", "কলারোয়া", "কালীগঞ্জ", "শ্যামনগর", "তালা"],
    "চুয়াডাঙ্গা": ["চুয়াডাঙ্গা সদর", "আলমডাঙ্গা", "দামুড়হুদা", "জীবননগর"],
  },
  "রাজশাহী": {
    "রাজশাহী": ["বাঘা", "বাগমারা", "চারঘাট", "দুর্গাপুর", "গোদাগাড়ী", "মোহনপুর", "পবা", "পুঠিয়া", "তানোর", "রাজশাহী মহানগর"],
    "বগুড়া": ["বগুড়া সদর", "আদমদীঘি", "ধুনট", "দুপচাঁচিয়া", "গাবতলী", "কাহালু", "নন্দীগ্রাম", "শাজাহানপুর", "শেরপুর", "শিবগঞ্জ", "সোনাতলা"],
    "চাঁপাইনবাবগঞ্জ": ["চাঁপাইনবাবগঞ্জ সদর", "ভোলাহাট", "গোমস্তাপুর", "নাচোল", "শিবগঞ্জ"],
    "জয়পুরহাট": ["জয়পুরহাট সদর", "আক্কেলপুর", "কালাই", "ক্ষেতলাল", "পাঁচবিবি"],
    "নওগাঁ": ["নওগাঁ সদর", "আত্রাই", "বদলগাছী", "ধামইরহাট", "মান্দা", "মহাদেবপুর", "নিয়ামতপুর", "পত্নীতলা", "পোরশা", "রাণীনগর", "সাপাহার"],
    "নাটোর": ["নাটোর সদর", "বাগাতিপাড়া", "বড়াইগ্রাম", "গুরুদাসপুর", "লালপুর", "নলডাঙ্গা", "সিংড়া"],
    "পাবনা": ["পাবনা সদর", "আটঘরিয়া", "বেড়া", "ভাঙ্গুড়া", "চাটমোহর", "ফরিদপুর", "ঈশ্বরদী", "সাঁথিয়া", "সুজানগর"],
    "সিরাজগঞ্জ": ["সিরাজগঞ্জ সদর", "বেলকুচি", "চৌহালী", "কামারখন্দ", "কাজীপুর", "রায়গঞ্জ", "শাহজাদপুর", "তাড়াশ", "উল্লাপাড়া"],
  },
  "রংপুর": {
    "রংপুর": ["রংপুর সদর", "বদরগঞ্জ", "গঙ্গাচড়া", "কাউনিয়া", "মিঠাপুকুর", "পীরগাছা", "পীরগঞ্জ", "তারাগঞ্জ"],
    "দিনাজপুর": ["দিনাজপুর সদর", "বিরামপুর", "বীরগঞ্জ", "বিরল", "বোচাগঞ্জ", "ফুলবাড়ী", "ঘোড়াঘাট", "হাকিমপুর", "কাহারোল", "খানসামা", "নবাবগঞ্জ", "পার্বতীপুর"],
    "গাইবান্ধা": ["গাইবান্ধা সদর", "ফুলছড়ি", "গোবিন্দগঞ্জ", "পলাশবাড়ী", "সাদুল্লাপুর", "সাঘাটা", "সুন্দরগঞ্জ"],
    "কুড়িগ্রাম": ["কুড়িগ্রাম সদর", "ভূরুঙ্গামারী", "চর রাজীবপুর", "চিলমারী", "ফুলবাড়ী", "নাগেশ্বরী", "রাজারহাট", "রৌমারী", "উলিপুর"],
    "লালমনিরহাট": ["লালমনিরহাট সদর", "আদিতমারী", "হাতীবান্ধা", "কালীগঞ্জ", "পাটগ্রাম"],
    "নীলফামারী": ["নীলফামারী সদর", "ডিমলা", "ডোমার", "জলঢাকা", "কিশোরগঞ্জ", "সৈয়দপুর"],
    "পঞ্চগড়": ["পঞ্চগড় সদর", "আটোয়ারী", "বোদা", "দেবীগঞ্জ", "তেঁতুলিয়া"],
    "ঠাকুরগাঁও": ["ঠাকুরগাঁও সদর", "বালিয়াডাঙ্গী", "হরিপুর", "পীরগঞ্জ", "রাণীশংকাইল"],
  },
  "বরিশাল": {
    "বরিশাল": ["বরিশাল সদর", "আগৈলঝাড়া", "বাবুগঞ্জ", "বাকেরগঞ্জ", "বানারীপাড়া", "গৌরনদী", "হিজলা", "মেহেন্দিগঞ্জ", "মুলাদী", "উজিরপুর"],
    "বরগুনা": ["বরগুনা সদর", "আমতলী", "বামনা", "বেতাগী", "পাথরঘাটা", "তালতলী"],
    "ভোলা": ["ভোলা সদর", "বোরহানউদ্দিন", "চরফ্যাশন", "দৌলতখান", "লালমোহন", "মনপুরা", "তজুমদ্দিন"],
    "ঝালকাঠি": ["ঝালকাঠি সদর", "কাঁঠালিয়া", "নলছিটি", "রাজাপুর"],
    "পটুয়াখালী": ["পটুয়াখালী সদর", "বাউফল", "দশমিনা", "দুমকি", "গলাচিপা", "কলাপাড়া", "মির্জাগঞ্জ", "রাঙ্গাবালী"],
    "পিরোজপুর": ["পিরোজপুর সদর", "ভান্ডারিয়া", "ইন্দুরকানী", "কাউখালী", "মঠবাড়ীয়া", "নাজিরপুর", "নেছারাবাদ (স্বরূপকাঠী)"],
  },
  "সিলেট": {
    "সিলেট": ["সিলেট সদর", "বালাগঞ্জ", "বিয়ানীবাজার", "বিশ্বনাথ", "কোম্পানীগঞ্জ", "ফেঞ্চুগঞ্জ", "গোলাপগঞ্জ", "গোয়াইনঘাট", "জৈন্তাপুর", "জকিগঞ্জ", "কানাইঘাট", "দক্ষিণ সুরমা", "ওসমানীনগর"],
    "হবিগঞ্জ": ["হবিগঞ্জ সদর", "আজমিরীগঞ্জ", "বাহুবল", "বানিয়াচং", "চুনারুঘাট", "লাখাই", "মাধবপুর", "নবীগঞ্জ"],
    "মৌলভীবাজার": ["মৌলভীবাজার সদর", "বড়লেখা", "কমলগঞ্জ", "কুলাউড়া", "রাজনগর", "শ্রীমঙ্গল", "জুড়ী"],
    "সুনামগঞ্জ": ["সুনামগঞ্জ সদর", "বিশ্বম্ভরপুর", "ছাতক", "দিরাই", "ধর্মপাশা", "দোয়ারাবাজার", "জগন্নাথপুর", "জামালগঞ্জ", "শাল্লা", "তাহিরপুর", "মধ্যনগর"],
  },
  "ময়মনসিংহ": {
    "ময়মনসিংহ": ["ময়মনসিংহ সদর", "ভালুকা", "ধোবাউড়া", "ফুলবাড়ীয়া", "গফরগাঁও", "গৌরীপুর", "হালুয়াঘাট", "ঈশ্বরগঞ্জ", "মুক্তাগাছা", "নান্দাইল", "ফুলপুর", "তারাকান্দা", "ত্রিশাল"],
    "জামালপুর": ["জামালপুর সদর", "বকশীগঞ্জ", "দেওয়ানগঞ্জ", "ইসলামপুর", "মাদারগঞ্জ", "মেলান্দহ", "সরিশাবাড়ী"],
    "নেত্রকোনা": ["নেত্রকোনা সদর", "আটপাড়া", "বারহাট্টা", "দুর্গাপুর", "কলমাকান্দা", "কেন্দুয়া", "খালিয়াজুরি", "মদন", "মোহনগঞ্জ", "পূর্বধলা"],
    "শেরপুর": ["শেরপুর সদর", "ঝিনাইগাতী", "নকলা", "নালিতাবাড়ী", "শ্রীবরদী"],
  },
};
        const ALL_DISTRICTS = Object.values(BANGLADESH_LOCATIONS).flatMap((divObj) =>
  Object.keys(divObj)
);

const getUpazilasByDistrict = (districtName) => {
  if (!districtName) return [];
  for (const divObj of Object.values(BANGLADESH_LOCATIONS)) {
    if (divObj[districtName]) {
      return divObj[districtName];
    }
  }
  return [];
};

const findDivisionByDistrict = (districtName) => {
  if (!districtName) return "";
  for (const [divName, divObj] of Object.entries(BANGLADESH_LOCATIONS)) {
    if (divObj[districtName]) {
      return divName;
    }
  }
  return "";
};

const cleanPhone = (phone = "") => phone.replace(/\D/g, "").slice(0, 11);

const isValidBDPhone = (phone = "") => /^01[3-9]\d{8}$/.test(cleanPhone(phone));

const isSpecialFreeProvider = (phone, profession) =>
  cleanPhone(phone) === SPECIAL_FREE_PROVIDER_PHONE &&
  profession === SPECIAL_FREE_PROVIDER_PROFESSION;

const getMembershipStatus = (profile) => {
  if (!profile) {
    return {
      isActive: false,
      daysLeft: 0,
      statusText: "অ্যাকাউন্ট নেই",
      isExpiringSoon: false,
      isExpiredToday: false,
    };
  }
  if (profile.isBlocked) {
    return {
      isActive: false,
      daysLeft: 0,
      statusText: "ব্লক করা হয়েছে",
      isExpiringSoon: false,
      isExpiredToday: false,
    };
  }
  if (profile.accountType === "owner") {
    return {
      isActive: true,
      daysLeft: 9999,
      statusText: "ফ্রি অ্যাকাউন্ট",
      isExpiringSoon: false,
      isExpiredToday: false,
    };
  }
  if (isSpecialFreeProvider(profile.phone, profile.profession)) {
    return {
      isActive: true,
      daysLeft: 9999,
      statusText: "বিশেষ ফ্রি সদস্যপদ",
      isExpiringSoon: false,
      isExpiredToday: false,
    };
  }
  if (!profile.subscriptionExpiry) {
    return {
      isActive: false,
      daysLeft: 0,
      statusText: "মেয়াদ সক্রিয় নয়",
      isExpiringSoon: false,
      isExpiredToday: false,
    };
  }

  const now = new Date();
  const expiry = new Date(profile.subscriptionExpiry);
  const diffMs = expiry.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfToday = startOfToday + 24 * 60 * 60 * 1000 - 1;
  const expiryMs = expiry.getTime();

  const isExpiredToday = expiryMs >= startOfToday && expiryMs <= endOfToday;
  const isExpiringSoon = daysLeft > 0 && daysLeft <= 7;

  if (expiryMs > now.getTime()) {
    return {
      isActive: true,
      daysLeft,
      statusText: `সক্রিয় (বাকি ${daysLeft} দিন)`,
      isExpiringSoon,
      isExpiredToday,
    };
  }

  return {
    isActive: false,
    daysLeft: 0,
    statusText: "মেয়াদ শেষ হয়েছে",
    isExpiringSoon: false,
    isExpiredToday,
  };
};

const writeAuditLog = async (actorPhone, action, details = "") => {
  try {
    const logRef = doc(collection(db, "nirmanzone_audit_logs"));
    await setDoc(logRef, {
      actorPhone: cleanPhone(actorPhone) || "system",
      action,
      details,
      createdAt: new Date().toISOString(),
      timestamp: serverTimestamp(),
    });
  } catch (err) {
    console.warn("Audit log error:", err.message);
  }
};
     export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [shops, setShops] = useState([]);
  const [payments, setPayments] = useState([]);
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [currentUserPhone, setCurrentUserPhone] = useState(() => {
    try {
      return cleanPhone(localStorage.getItem("nirmanzone_active_phone")) || "";
    } catch {
      return "";
    }
  });

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  const [toast, setToast] = useState(null);

  const [authMode, setAuthMode] = useState("login");
  const [loginPhone, setLoginPhone] = useState("");
  const [regAccountType, setRegAccountType] = useState("owner");
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regProfession, setRegProfession] = useState(SERVICE_PROVIDER_PROFESSIONS[0]);
  const [regExperience, setRegExperience] = useState("");
  const [regDivision, setRegDivision] = useState("");
  const [regDistrict, setRegDistrict] = useState("");
  const [regUpazila, setRegUpazila] = useState("");
  const [regAreaType, setRegAreaType] = useState("গ্রাম/ইউনিয়ন");
  const [regUnionOrWard, setRegUnionOrWard] = useState("");
  const [regVillageOrMoholla, setRegVillageOrMoholla] = useState("");
  const [regShopName, setRegShopName] = useState("");
  const [regShopCategories, setRegShopCategories] = useState([]);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [showJobModal, setShowJobModal] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobCategory, setJobCategory] = useState(JOB_CATEGORIES[0]);
  const [jobProfessionNeeded, setJobProfessionNeeded] = useState(SERVICE_PROVIDER_PROFESSIONS[0]);
  const [jobDesc, setJobDesc] = useState("");
  const [jobDivision, setJobDivision] = useState("");
  const [jobDistrict, setJobDistrict] = useState("");
  const [jobUpazila, setJobUpazila] = useState("");
  const [jobAreaDetail, setJobAreaDetail] = useState("");
  const [jobBudget, setJobBudget] = useState("");
  const [jobStartDate, setJobStartDate] = useState("");
  const [jobContactPhone, setJobContactPhone] = useState("");
  const [postingJob, setPostingJob] = useState(false);

  const [searchProf, setSearchProf] = useState("");
  const [searchDiv, setSearchDiv] = useState("");
  const [searchDist, setSearchDist] = useState("");
  const [searchUpazila, setSearchUpazila] = useState("");
  const [searchUnionOrWard, setSearchUnionOrWard] = useState("");
  const [searchArea, setSearchArea] = useState("");

  const [shopFilterCat, setShopFilterCat] = useState("");
  const [shopFilterDistrict, setShopFilterDistrict] = useState("");
  const [shopFilterUpazila, setShopFilterUpazila] = useState("");

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payMethod, setPayMethod] = useState("bkash");
  const [trxIdInput, setTrxIdInput] = useState("");
  const [senderPhoneInput, setSenderPhoneInput] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);

  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const [adminPhoneInput, setAdminPhoneInput] = useState(DEFAULT_ADMIN_PHONE);
  const [adminPinInput, setAdminPinInput] = useState("");
  const [adminOtpInput, setAdminOtpInput] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [failedAdminAttempts, setFailedAdminAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(0);
  const [adminSubTab, setAdminSubTab] = useState("overview");

  const [editSettings, setEditSettings] = useState(DEFAULT_SETTINGS);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const showToast = (text, type = "info") => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4200);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setAuthUser(user);
        setAuthLoading(false);
      } else {
        try {
          await signInAnonymously(auth);
        } catch (err) {
          console.error("Auth error:", err);
          setAuthLoading(false);
        }
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authUser) return;

    const unsubUsers = onSnapshot(collection(db, "nirmanzone_users"), (snap) => {
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubJobs = onSnapshot(collection(db, "nirmanzone_jobs"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
      setJobs(list);
    });

    const unsubShops = onSnapshot(collection(db, "nirmanzone_shops"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
      setShops(list);
    });

    const unsubPayments = onSnapshot(collection(db, "nirmanzone_payments"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
      setPayments(list);
    });

    const unsubReports = onSnapshot(collection(db, "nirmanzone_reports"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
      setReports(list);
    });

    const unsubLogs = onSnapshot(collection(db, "nirmanzone_audit_logs"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
      setAuditLogs(list.slice(0, 60));
    });

    const unsubSettings = onSnapshot(doc(db, "nirmanzone_settings", "main"), (docSnap) => {
      if (docSnap.exists()) {
        const merged = { ...DEFAULT_SETTINGS, ...docSnap.data() };
        setSettings(merged);
        setEditSettings(merged);
      }
    });

    return () => {
      unsubUsers();
      unsubJobs();
      unsubShops();
      unsubPayments();
      unsubReports();
      unsubLogs();
      unsubSettings();
    };
  }, [authUser]);

  const currentUser = useMemo(
    () => users.find((u) => cleanPhone(u.phone) === cleanPhone(currentUserPhone)) || null,
    [users, currentUserPhone]
  );

  const currentUserShop = useMemo(() => {
    if (!currentUser?.phone) return null;
    return shops.find((s) => cleanPhone(s.ownerPhone) === cleanPhone(currentUser.phone)) || null;
  }, [shops, currentUser]);

  const membership = useMemo(() => getMembershipStatus(currentUser), [currentUser]);

  useEffect(() => {
    if (currentUser?.phone && !jobContactPhone) {
      setJobContactPhone(currentUser.phone);
    }
  }, [currentUser, jobContactPhone]);
           const handleLoginByPhone = async (e) => {
    e.preventDefault();
    const cleaned = cleanPhone(loginPhone);
    if (!isValidBDPhone(cleaned)) {
      return showToast("সঠিক ১১ সংখ্যার মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)", "error");
    }

    const found = users.find((u) => cleanPhone(u.phone) === cleaned);
    if (!found) {
      return showToast("এই নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি। নতুন অ্যাকাউন্ট খুলুন।", "error");
    }

    if (found.isBlocked) {
      return showToast("এই অ্যাকাউন্টটি ব্লক করা হয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।", "error");
    }

    setCurrentUserPhone(cleaned);
    localStorage.setItem("nirmanzone_active_phone", cleaned);
    await writeAuditLog(cleaned, "USER_LOGIN", `${found.fullName} (${found.accountType}) লগইন করেছেন`);
    showToast(`স্বাগতম, ${found.fullName}!`, "success");
    setActiveTab("home");
  };

  const toggleShopCategory = (cat) => {
    setRegShopCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const cleaned = cleanPhone(regPhone);
    if (!regName.trim()) return showToast("আপনার নাম লিখুন।", "error");
    if (!isValidBDPhone(cleaned)) return showToast("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।", "error");
    if (!regDivision || !regDistrict || !regUpazila) {
      return showToast("বিভাগ, জেলা এবং উপজেলা/থানা নির্বাচন করুন।", "error");
    }

    const exists = users.some((u) => cleanPhone(u.phone) === cleaned);
    if (exists) {
      return showToast("এই মোবাইল নম্বর দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে।", "error");
    }

    setSubmittingAuth(true);
    try {
      let activeAuthUser = auth.currentUser;
      if (!activeAuthUser) {
        const cred = await signInAnonymously(auth);
        activeAuthUser = cred.user;
      }

      const uid = activeAuthUser.uid;
      const isSpecialFree =
        regAccountType === "provider" &&
        isSpecialFreeProvider(cleaned, regProfession);

      const initialExpiry =
        regAccountType === "owner" || isSpecialFree
          ? new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString()
          : "";

      const selectedShopCategories =
        regShopCategories.length > 0 ? regShopCategories : [];

            const isShopRegistration =
        regAccountType === "provider" &&
        (Boolean(regShopName.trim()) || selectedShopCategories.length > 0);

      const userDoc = {
        uid,
        phone: cleaned,
        fullName: regName.trim(),
        accountType: regAccountType,
        profession:
          regAccountType === "provider" && !isShopRegistration ? regProfession : "",
        experience:
          regAccountType === "provider" && !isShopRegistration
            ? regExperience.trim()
            : "",
        shopName: regAccountType === "provider" ? regShopName.trim() : "",
        shopCategories: regAccountType === "provider" ? selectedShopCategories : [],
        bio: "",
        lookingForWork: regAccountType === "provider" ? true : false,
        division: regDivision,
        district: regDistrict,
        upazila: regUpazila,
        areaType: regAreaType,
        unionOrWard: regUnionOrWard.trim(),
        villageOrMoholla: regVillageOrMoholla.trim(),
        profilePhoto: "",
        samplePhoto: "",
        isApproved: regAccountType === "owner" || isSpecialFree ? true : false,
        isPermanentFree: regAccountType === "owner" || isSpecialFree,
        isBlocked: false,
        subscriptionExpiry: initialExpiry,
        createdAt: new Date().toISOString(),
      };

      await setDoc(doc(db, "nirmanzone_users", uid), userDoc);

      if (regAccountType === "provider" && (regShopName.trim() || selectedShopCategories.length > 0)) {
        const shopRef = doc(collection(db, "nirmanzone_shops"));
        await setDoc(shopRef, {
          ownerPhone: cleaned,
          ownerName: regName.trim(),
          shopName: regShopName.trim() || `${regName.trim()}-এর দোকান`,
          categories:
            selectedShopCategories.length > 0
              ? selectedShopCategories
              : ["অন্যান্য নির্মাণসামগ্রী"],
          description: "",
          priceHint: "",
          photo: "",
          division: regDivision,
          district: regDistrict,
          upazila: regUpazila,
          areaType: regAreaType,
          unionOrWard: regUnionOrWard.trim(),
          villageOrMoholla: regVillageOrMoholla.trim(),
          createdAt: new Date().toISOString(),
        });
      }

      await writeAuditLog(
        cleaned,
        "USER_REGISTER",
        `নতুন ${regAccountType === "owner" ? "মালিক/গ্রাহক" : "মিস্ত্রি ও দোকানদার"}: ${regName.trim()}`
      );

      setCurrentUserPhone(cleaned);
      localStorage.setItem("nirmanzone_active_phone", cleaned);

      if (regAccountType === "owner" || isSpecialFree) {
        showToast(
          isSpecialFree
            ? "আপনার বিশেষ ফ্রি মিস্ত্রি অ্যাকাউন্ট সক্রিয় হয়েছে!"
            : "আপনার ফ্রি মালিক/গ্রাহক অ্যাকাউন্ট তৈরি হয়েছে!",
          "success"
        );
        setActiveTab("home");
      } else {
        showToast(
          `রেজিস্ট্রেশন সম্পন্ন! বিকাশ (${settings.bkashNumber}) বা নগদ (${settings.nagadNumber}) এ ${settings.subscriptionFee} টাকা পাঠিয়ে TrxID দিন।`,
          "info"
        );
        setShowPaymentModal(true);
        setActiveTab("profile");
      }
    } catch (err) {
      showToast(`রেজিস্ট্রেশন ব্যর্থ: ${err.message}`, "error");
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogout = () => {
    setCurrentUserPhone("");
    setIsAdminAuthenticated(false);
    localStorage.removeItem("nirmanzone_active_phone");
    setActiveTab("home");
    showToast("আপনি লগআউট হয়েছেন।", "info");
  };

  const handleDeleteOwnAccount = async () => {
    if (!currentUser) return;
    if (currentUser.accountType !== "provider") {
      return showToast("শুধুমাত্র মিস্ত্রি ও দোকানদার অ্যাকাউন্টই ডিলিট করা যাবে।", "error");
    }

    const ok = window.confirm(
      "আপনি কি নিশ্চিতভাবে আপনার অ্যাকাউন্টটি ডিলিট করতে চান? পরে একই নম্বর দিয়ে নতুন অ্যাকাউন্ট খুলতে পারবেন।"
    );
    if (!ok) return;

    try {
      const targetDocId = currentUser.id || currentUser.uid || cleanPhone(currentUser.phone);
      await deleteDoc(doc(db, "nirmanzone_users", targetDocId));
      setCurrentUserPhone("");
      setIsAdminAuthenticated(false);
      localStorage.removeItem("nirmanzone_active_phone");
      setActiveTab("home");
      showToast("আপনার অ্যাকাউন্টটি ডিলিট করা হয়েছে।", "success");
    } catch (err) {
      showToast(`অ্যাকাউন্ট ডিলিট করতে সমস্যা: ${err.message}`, "error");
    }
  };

  const handleToggleLookingForWork = async () => {
    if (!currentUser || currentUser.accountType !== "provider") return;
    try {
      const nextVal = !currentUser.lookingForWork;
      const targetDocId = currentUser.id || currentUser.uid || cleanPhone(currentUser.phone);
      await updateDoc(doc(db, "nirmanzone_users", targetDocId), {
        lookingForWork: nextVal,
      });
      showToast(
        nextVal ? "'আমি কাজ খুঁজছি' ON করা হয়েছে।" : "'আমি কাজ খুঁজছি' OFF করা হয়েছে।",
        "success"
      );
    } catch (err) {
      showToast(`আপডেট ব্যর্থ: ${err.message}`, "error");
    }
  };
          const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      return showToast("কাজের বিজ্ঞাপন দিতে আগে লগইন বা অ্যাকাউন্ট খুলুন।", "error");
    }
    if (currentUser.isBlocked) {
      return showToast("আপনার অ্যাকাউন্টটি ব্লক করা হয়েছে।", "error");
    }
    if (!jobTitle.trim() || !jobDesc.trim() || !jobDivision || !jobDistrict || !jobUpazila) {
      return showToast("শিরোনাম, বিবরণ এবং ঠিকানা (বিভাগ, জেলা, উপজেলা) পূরণ করুন।", "error");
    }

    const contact = cleanPhone(jobContactPhone || currentUser.phone);
    if (!isValidBDPhone(contact)) {
      return showToast("সঠিক মোবাইল নম্বর দিন।", "error");
    }

    setPostingJob(true);
    try {
      const jobRef = doc(collection(db, "nirmanzone_jobs"));
      await setDoc(jobRef, {
        title: jobTitle.trim(),
        category: jobCategory,
        professionNeeded: jobProfessionNeeded,
        description: jobDesc.trim(),
        division: jobDivision,
        district: jobDistrict,
        upazila: jobUpazila,
        areaDetail: jobAreaDetail.trim(),
        budget: jobBudget.trim(),
        startDate: jobStartDate || "",
        contactPhone: contact,
        ownerPhone: currentUser.phone,
        ownerName: currentUser.fullName,
        photo: "",
        status: "open",
        createdAt: new Date().toISOString(),
      });

      await writeAuditLog(currentUser.phone, "JOB_POSTED", `কাজের বিজ্ঞাপন: ${jobTitle.trim()}`);
      setJobTitle("");
      setJobDesc("");
      setJobAreaDetail("");
      setJobBudget("");
      setJobStartDate("");
      setShowJobModal(false);
      showToast("কাজের বিজ্ঞাপন প্রকাশ করা হয়েছে!", "success");
    } catch (err) {
      showToast(`বিজ্ঞাপন প্রকাশে সমস্যা: ${err.message}`, "error");
    } finally {
      setPostingJob(false);
    }
  };

  const handleCloseJob = async (jobId) => {
    try {
      await updateDoc(doc(db, "nirmanzone_jobs", jobId), {
        status: "closed",
        closedAt: new Date().toISOString(),
      });
      showToast("কাজ সম্পন্ন হিসেবে বন্ধ করা হয়েছে।", "success");
    } catch (err) {
      showToast(`বন্ধ করতে সমস্যা: ${err.message}`, "error");
    }
  };

  const handleDeleteJob = async (jobItem) => {
    if (!currentUser || !jobItem?.id) return;
    const isOwner =
      cleanPhone(jobItem.ownerPhone || jobItem.contactPhone) === cleanPhone(currentUser.phone);
    if (!isOwner) {
      return showToast("শুধুমাত্র নিজের কাজের বিজ্ঞাপন ডিলিট করতে পারবেন।", "error");
    }

    const ok = window.confirm(`আপনি কি "${jobItem.title}" কাজের পোস্টটি ডিলিট করতে চান?`);
    if (!ok) return;

    try {
      await deleteDoc(doc(db, "nirmanzone_jobs", jobItem.id));
      await writeAuditLog(
        currentUser.phone,
        "JOB_DELETED_BY_OWNER",
        `কাজের পোস্ট ডিলিট: ${jobItem.title}`
      );
      showToast("কাজের পোস্টটি ডিলিট করা হয়েছে।", "success");
    } catch (err) {
      showToast(`ডিলিট করতে সমস্যা: ${err.message}`, "error");
    }
  };

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      return showToast("আগে আপনার অ্যাকাউন্টে লগইন করুন।", "error");
    }

    const cleanTrx = trxIdInput.trim().toUpperCase();
    if (cleanTrx.length < 6) {
      return showToast("সঠিক Transaction ID (TrxID) লিখুন।", "error");
    }

    const cleanSenderPhone = senderPhoneInput.trim();
    if (cleanSenderPhone.length < 10) {
      return showToast("যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি লিখুন।", "error");
    }

    setSubmittingPayment(true);
    try {
      const dupQuery = query(
        collection(db, "nirmanzone_payments"),
        where("trxId", "==", cleanTrx)
      );
      const dupSnap = await getDocs(dupQuery);
      const alreadyUsedByOther = dupSnap.docs.some(
        (d) => cleanPhone(d.data().userPhone) !== cleanPhone(currentUser.phone)
      );

      if (alreadyUsedByOther) {
        setSubmittingPayment(false);
        return showToast("এই Transaction ID অন্য ব্যবহারকারী ব্যবহার করেছেন।", "error");
      }

      const targetWallet =
        payMethod === "nagad" ? settings.nagadNumber : settings.bkashNumber;

      const payRef = doc(collection(db, "nirmanzone_payments"));
      await setDoc(payRef, {
        userPhone: currentUser.phone,
        userName: currentUser.fullName,
        profession: currentUser.profession || "",
        method: payMethod,
        targetWallet,
        amount: Number(settings.subscriptionFee) || 50,
        days: Number(settings.subscriptionDays) || 90,
        trxId: cleanTrx,
        senderPhone: cleanSenderPhone,
        screenshot: "",
        status: "pending",
        createdAt: new Date().toISOString(),
      });

      await writeAuditLog(
        currentUser.phone,
        "PAYMENT_SUBMITTED",
        `TrxID: ${cleanTrx} (${payMethod.toUpperCase()}), ${settings.subscriptionFee} টাকা`
      );

      setTrxIdInput("");
      setShowPaymentModal(false);
      showToast("পেমেন্ট তথ্য জমা হয়েছে। অ্যাডমিন যাচাই করে সদস্যপদ চালু করবেন।", "success");
    } catch (err) {
      showToast(`পেমেন্ট জমা দিতে সমস্যা: ${err.message}`, "error");
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleApprovePayment = async (paymentItem) => {
    if (!isAdminAuthenticated) return showToast("শুধুমাত্র অ্যাডমিন অনুমোদন করতে পারবেন।", "error");
    try {
      const daysToAdd = Number(paymentItem.days || settings.subscriptionDays || 90);
      const userDoc = users.find((u) => cleanPhone(u.phone) === cleanPhone(paymentItem.userPhone));
      const baseDate =
        userDoc?.subscriptionExpiry && new Date(userDoc.subscriptionExpiry) > new Date()
          ? new Date(userDoc.subscriptionExpiry)
          : new Date();
      const nextExpiry = new Date(baseDate.getTime() + daysToAdd * 24 * 60 * 60 * 1000).toISOString();

      await updateDoc(doc(db, "nirmanzone_payments", paymentItem.id), {
        status: "approved",
        approvedAt: new Date().toISOString(),
      });

      if (userDoc) {
        const targetDocId = userDoc.id || userDoc.uid || cleanPhone(paymentItem.userPhone);
        await updateDoc(doc(db, "nirmanzone_users", targetDocId), {
          isApproved: true,
          subscriptionExpiry: nextExpiry,
        });
      }

      await writeAuditLog(
        settings.adminPhone,
        "PAYMENT_APPROVED",
        `${paymentItem.userPhone} (TrxID: ${paymentItem.trxId}) - ${daysToAdd} দিন`
      );

      showToast(`${paymentItem.userName}-এর সদস্যপদ অনুমোদিত হয়েছে।`, "success");
    } catch (err) {
      showToast(`অনুমোদন ব্যর্থ: ${err.message}`, "error");
    }
  };

  const handleRejectPayment = async (paymentItem) => {
    if (!isAdminAuthenticated) return;
    try {
      await updateDoc(doc(db, "nirmanzone_payments", paymentItem.id), {
        status: "rejected",
        rejectedAt: new Date().toISOString(),
      });

      await writeAuditLog(
        settings.adminPhone,
        "PAYMENT_REJECTED",
        `${paymentItem.userPhone} (TrxID: ${paymentItem.trxId}) বাতিল`
      );

      showToast("পেমেন্ট বাতিল করা হয়েছে।", "info");
    } catch (err) {
      showToast(`বাতিল করতে সমস্যা: ${err.message}`, "error");
    }
  };
          const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportTarget || !reportReason.trim()) {
      return showToast("রিপোর্টের কারণ লিখুন।", "error");
    }

    setSubmittingReport(true);
    try {
      const repRef = doc(collection(db, "nirmanzone_reports"));
      await setDoc(repRef, {
        targetType: reportTarget.type,
        targetId: reportTarget.id,
        targetName: reportTarget.name,
        targetPhone: reportTarget.phone || "",
        reporterPhone: currentUserPhone || "guest",
        reason: reportReason.trim(),
        status: "open",
        createdAt: new Date().toISOString(),
      });

      await writeAuditLog(
        currentUserPhone || "guest",
        "REPORT_SUBMITTED",
        `${reportTarget.name}: ${reportReason.trim()}`
      );

      setReportReason("");
      setReportTarget(null);
      showToast("রিপোর্ট পাঠানো হয়েছে।", "success");
    } catch (err) {
      showToast(`রিপোর্ট পাঠাতে সমস্যা: ${err.message}`, "error");
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    const now = Date.now();
    if (lockoutUntil > now) {
      const secLeft = Math.ceil((lockoutUntil - now) / 1000);
      return showToast(`সাময়িক লক: ${secLeft} সেকেন্ড পর চেষ্টা করুন।`, "error");
    }

    const phone = cleanPhone(adminPhoneInput);
    const activeAdminPhone = cleanPhone(settings.adminPhone || DEFAULT_ADMIN_PHONE);

    if (phone !== activeAdminPhone) {
      const nextFail = failedAdminAttempts + 1;
      setFailedAdminAttempts(nextFail);
      if (nextFail >= 4) {
        setLockoutUntil(Date.now() + 60 * 1000);
        return showToast("সাময়িকভাবে লক করা হয়েছে।", "error");
      }
      return showToast("অ্যাডমিন নম্বর সঠিক নয়!", "error");
    }

    const enteredPin = String(adminPinInput || "").trim();
    if (!enteredPin) {
      return showToast("PIN লিখুন।", "error");
    }

    if (generatedOtp && String(adminOtpInput || "").trim() !== String(generatedOtp).trim()) {
      return showToast("OTP সঠিক নয়!", "error");
    }

    try {
      if (!auth.currentUser) {
        await signInAnonymously(auth);
      }
      await auth.currentUser.getIdToken(true);

      const secSnap = await getDoc(doc(db, "nirmanzone_admin_config", "security"));
      if (!secSnap.exists()) {
        return showToast("Firestore-এ nirmanzone_admin_config/security পাওয়া যায়নি।", "error");
      }

      const data = secSnap.data() || {};
      const savedPin = data.pin !== undefined && data.pin !== null ? String(data.pin).trim() : "";

      const encoder = new TextEncoder();
      const hashBuf = await crypto.subtle.digest("SHA-256", encoder.encode(enteredPin));
      const computedHash = Array.from(new Uint8Array(hashBuf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const isPinMatch =
        (savedPin && savedPin === enteredPin) ||
        (data.pinSha256 && String(data.pinSha256).trim() === computedHash);

      if (!isPinMatch) {
        const nextFail = failedAdminAttempts + 1;
        setFailedAdminAttempts(nextFail);
        await writeAuditLog(phone, "ADMIN_LOGIN_FAILED", `ভুল PIN চেষ্টা (#${nextFail})`);
        if (nextFail >= 4) {
          setLockoutUntil(Date.now() + 60 * 1000);
          return showToast("৪ বার ভুল PIN দেওয়ায় ১ মিনিট পর চেষ্টা করুন।", "error");
        }
        return showToast("ভুল PIN!", "error");
      }

      setFailedAdminAttempts(0);
      setLockoutUntil(0);
      setIsAdminAuthenticated(true);
      setAdminOtpInput("");
      setGeneratedOtp("");
      await writeAuditLog(phone, "ADMIN_LOGIN_SUCCESS", "অ্যাডমিন প্যানেলে লগইন সফল");
      showToast("অ্যাডমিন প্যানেলে লগইন হয়েছে!", "success");
    } catch (err) {
      showToast(`লগইনে সমস্যা: ${err.message || err}`, "error");
    }
  };

  const handleSendAdminOtp = () => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    showToast(`OTP কোড: ${code}`, "info");
  };

  const handleAdminToggleBlock = async (userItem) => {
    if (!isAdminAuthenticated) return;
    try {
      const nextBlock = !userItem.isBlocked;
      const targetDocId = userItem.id || userItem.uid || cleanPhone(userItem.phone);
      await updateDoc(doc(db, "nirmanzone_users", targetDocId), {
        isBlocked: nextBlock,
      });
      await writeAuditLog(
        settings.adminPhone,
        nextBlock ? "USER_BLOCKED" : "USER_UNBLOCKED",
        `${userItem.fullName} (${userItem.phone})`
      );
      showToast(nextBlock ? "ব্যবহারকারী ব্লক করা হয়েছে।" : "ব্যবহারকারী আনব্লক করা হয়েছে।", "success");
    } catch (err) {
      showToast(`ব্যর্থ: ${err.message}`, "error");
    }
  };

  const handleAdminToggleMembership = async (userItem, activateDays = 90) => {
    if (!isAdminAuthenticated) return;
    try {
      const st = getMembershipStatus(userItem);
      const targetDocId = userItem.id || userItem.uid || cleanPhone(userItem.phone);
      if (st.isActive && !userItem.isPermanentFree) {
        await updateDoc(doc(db, "nirmanzone_users", targetDocId), {
          subscriptionExpiry: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        });
        await writeAuditLog(settings.adminPhone, "MEMBERSHIP_DEACTIVATED", `${userItem.phone}`);
        showToast("সদস্যপদ সাময়িক বন্ধ করা হয়েছে।", "info");
      } else {
        const nextExp = new Date(
          Date.now() + Number(activateDays || 90) * 24 * 60 * 60 * 1000
        ).toISOString();
        await updateDoc(doc(db, "nirmanzone_users", targetDocId), {
          isApproved: true,
          subscriptionExpiry: nextExp,
        });
        await writeAuditLog(
          settings.adminPhone,
          "MEMBERSHIP_ACTIVATED",
          `${userItem.phone} (${activateDays} দিন)`
        );
        showToast(`${activateDays} দিনের সদস্যপদ চালু করা হয়েছে।`, "success");
      }
    } catch (err) {
      showToast(`ব্যর্থ: ${err.message}`, "error");
    }
  };

  const handleAdminDeleteUser = async (userItem) => {
    if (!isAdminAuthenticated || !userItem) return;
    const ok = window.confirm(
      `আপনি কি "${userItem.fullName || userItem.phone}" (${userItem.phone}) এর অ্যাকাউন্টটি ডিলিট করতে চান?`
    );
    if (!ok) return;

    try {
      const targetDocId = userItem.id || userItem.uid || cleanPhone(userItem.phone);
      await deleteDoc(doc(db, "nirmanzone_users", targetDocId));
      await writeAuditLog(
        settings.adminPhone,
        "USER_DELETED",
        `${userItem.fullName || ""} (${userItem.phone}) ডিলিট`
      );
      showToast("অ্যাকাউন্টটি ডিলিট করা হয়েছে।", "success");
    } catch (err) {
      showToast(`ডিলিট করতে সমস্যা: ${err.message}`, "error");
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!isAdminAuthenticated) return;
    try {
      const payload = {
        bkashNumber: cleanPhone(editSettings.bkashNumber) || DEFAULT_SETTINGS.bkashNumber,
        nagadNumber: cleanPhone(editSettings.nagadNumber) || DEFAULT_SETTINGS.nagadNumber,
        subscriptionFee: Number(editSettings.subscriptionFee) || 50,
        subscriptionDays: Number(editSettings.subscriptionDays) || 90,
        adminPhone: cleanPhone(editSettings.adminPhone) || DEFAULT_ADMIN_PHONE,
        adminEmailOrContact: editSettings.adminEmailOrContact.trim() || DEFAULT_ADMIN_PHONE,
      };
      await setDoc(doc(db, "nirmanzone_settings", "main"), payload, { merge: true });
      await writeAuditLog(payload.adminPhone, "SETTINGS_UPDATED", "সেটিংস সংরক্ষিত");
      showToast("সেটিংস সংরক্ষিত হয়েছে।", "success");
    } catch (err) {
      showToast(`সেটিংস সংরক্ষণে ব্যর্থ: ${err.message}`, "error");
    }
  };

  const filteredProviders = useMemo(() => {
    const list = users.filter((u) => {
      if (u.accountType !== "provider" || u.isBlocked) return false;
      const st = getMembershipStatus(u);
      if (!st.isActive) return false;

      if (searchProf && u.profession !== searchProf) return false;
      if (searchDiv && u.division !== searchDiv) return false;
      if (searchDist && u.district !== searchDist) return false;
      if (searchUpazila && u.upazila !== searchUpazila) return false;
      if (
        searchUnionOrWard.trim() &&
        !(u.unionOrWard || "").toLowerCase().includes(searchUnionOrWard.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        searchArea.trim() &&
        !(u.villageOrMoholla || "").toLowerCase().includes(searchArea.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      const workDiff = Number(Boolean(b.lookingForWork)) - Number(Boolean(a.lookingForWork));
      if (workDiff !== 0) return workDiff;
      return (b.createdAt || "").localeCompare(a.createdAt || "");
    });
  }, [users, searchProf, searchDiv, searchDist, searchUpazila, searchUnionOrWard, searchArea]);

  const filteredShops = useMemo(() => {
    return shops.filter((s) => {
      if (shopFilterCat && !(s.categories || []).includes(shopFilterCat)) return false;
      if (shopFilterDistrict && s.district !== shopFilterDistrict) return false;
      if (shopFilterUpazila && s.upazila !== shopFilterUpazila) return false;
      return true;
    });
  }, [shops, shopFilterCat, shopFilterDistrict, shopFilterUpazila]);

  const shopUpazilaOptions = useMemo(
    () => getUpazilasByDistrict(shopFilterDistrict),
    [shopFilterDistrict]
  );

  const ownersList = useMemo(() => users.filter((u) => u.accountType === "owner"), [users]);
  const providersList = useMemo(() => users.filter((u) => u.accountType === "provider"), [users]);
  const expiredProvidersList = useMemo(
    () =>
      providersList.filter((u) => !u.isPermanentFree && !getMembershipStatus(u).isActive),
    [providersList]
  );

  const searchDistricts = useMemo(
    () => (searchDiv && BANGLADESH_LOCATIONS[searchDiv] ? Object.keys(BANGLADESH_LOCATIONS[searchDiv]) : []),
    [searchDiv]
  );
  const searchUpazilas = useMemo(
    () =>
      searchDiv && searchDist && BANGLADESH_LOCATIONS[searchDiv]?.[searchDist]
        ? BANGLADESH_LOCATIONS[searchDiv][searchDist]
        : [],
    [searchDiv, searchDist]
  );

  const regDistricts = useMemo(
    () => (regDivision && BANGLADESH_LOCATIONS[regDivision] ? Object.keys(BANGLADESH_LOCATIONS[regDivision]) : []),
    [regDivision]
  );
  const regUpazilas = useMemo(
    () =>
      regDivision && regDistrict && BANGLADESH_LOCATIONS[regDivision]?.[regDistrict]
        ? BANGLADESH_LOCATIONS[regDivision][regDistrict]
        : [],
    [regDivision, regDistrict]
  );

  const jobDistricts = useMemo(
    () => (jobDivision && BANGLADESH_LOCATIONS[jobDivision] ? Object.keys(BANGLADESH_LOCATIONS[jobDivision]) : []),
    [jobDivision]
  );
  const jobUpazilas = useMemo(
    () =>
      jobDivision && jobDistrict && BANGLADESH_LOCATIONS[jobDivision]?.[jobDistrict]
        ? BANGLADESH_LOCATIONS[jobDivision][jobDistrict]
        : [],
    [jobDivision, jobDistrict]
  );
            if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-700 font-semibold">
        নির্মাণ জোন লোড হচ্ছে...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 pb-24">
      {toast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm">
          <div
            className={`px-4 py-3 rounded-xl shadow-lg text-white text-sm font-semibold ${
              toast.type === "error"
                ? "bg-rose-600"
                : toast.type === "success"
                ? "bg-emerald-600"
                : "bg-slate-800"
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      <header className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white shadow-md sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div onClick={() => setActiveTab("home")} className="cursor-pointer flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 font-extrabold flex items-center justify-center text-lg shadow">
              নি
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight leading-tight">নির্মাণ জোন</h1>
              <p className="text-[11px] text-emerald-100">
                মিস্ত্রি, ঠিকাদার ও নির্মাণসামগ্রীর বিশ্বস্ত ঠিকানা
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {currentUser ? (
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3 py-2 rounded-xl transition"
              >
                {currentUser.fullName}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setActiveTab("profile");
                }}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold px-3.5 py-2 rounded-xl shadow transition"
              >
                লগইন / রেজিস্ট্রেশন
              </button>
            )}
          </div>
        </div>
      </header>

      {currentUser?.accountType === "provider" && !currentUser?.isPermanentFree && (
        <div className="max-w-5xl mx-auto px-4 pt-3">
          {!membership.isActive && (
            <div className="bg-rose-50 border border-rose-300 text-rose-900 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div>
                <p className="font-extrabold text-sm">
                  আপনার সদস্যপদ মেয়াদোত্তীর্ণ / সক্রিয় নয় ({membership.statusText})
                </p>
                <p className="text-xs font-bold text-pink-700 mt-1">
                  বিকাশ: {settings.bkashNumber} • নগদ: {settings.nagadNumber} ({settings.subscriptionFee} টাকা / {settings.subscriptionDays} দিন)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className="bg-pink-600 hover:bg-pink-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shrink-0"
              >
                বিকাশ / নগদ পেমেন্ট করুন
              </button>
            </div>
          )}

          {membership.isActive && membership.isExpiringSoon && (
            <div className="bg-amber-50 border border-amber-300 text-amber-950 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div>
                <p className="font-extrabold text-sm">
                  সতর্কবার্তা: আপনার সদস্যপদ মেয়াদ আর মাত্র {membership.daysLeft} দিন বাকি!
                </p>
                <p className="text-xs font-bold text-pink-700 mt-0.5">
                  বিকাশ: {settings.bkashNumber} • নগদ: {settings.nagadNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shrink-0"
              >
                মেয়াদ রিনিউ করুন
              </button>
            </div>
          )}

          {membership.isActive && !membership.isExpiredToday && (
            <div className="bg-slate-200 border border-slate-400 text-slate-900 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-extrabold text-sm">আপনার পেইড সদস্যপদ বর্তমানে সক্রিয় রয়েছে</p>
                <p className="text-xs font-bold text-rose-700 mt-0.5">
                  স্ট্যাটাস: {membership.statusText}
                </p>
                <p className="text-xs font-bold text-pink-700 mt-0.5">
                  বিকাশ: {settings.bkashNumber} • নগদ: {settings.nagadNumber} ({settings.subscriptionFee} টাকা / {settings.subscriptionDays} দিন)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className="bg-pink-600 hover:bg-pink-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shrink-0"
              >
                বিকাশ পেমেন্ট জমা দিন
              </button>
            </div>
          )}
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 pt-4">
        {activeTab === "home" && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
              <h2 className="text-xl font-extrabold text-slate-900">
                বাড়ির মালিক, মিস্ত্রি, ঠিকাদার ও নির্মাণসামগ্রীর বিশ্বস্ত ঠিকানা
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                মালিক ও গ্রাহক অ্যাকাউন্ট সম্পূর্ণ ফ্রি। মিস্ত্রি ও দোকানদারদের জন্য {settings.subscriptionFee} টাকা ({settings.subscriptionDays} দিনের সদস্যপদ (বিকাশ: {settings.bkashNumber}))
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("providers")}
                  className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 p-3.5 rounded-2xl text-left transition"
                >
                  <p className="font-extrabold text-emerald-900 text-sm">মিস্ত্রি খুঁজুন</p>
                  <p className="text-xs text-emerald-700 mt-0.5">{filteredProviders.length} জন সক্রিয়</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("jobs")}
                  className="bg-blue-50 hover:bg-blue-100 border border-blue-200 p-3.5 rounded-2xl text-left transition"
                >
                  <p className="font-extrabold text-blue-900 text-sm">কাজের বিজ্ঞাপন</p>
                  <p className="text-xs text-blue-700 mt-0.5">
                    {jobs.filter((j) => j.status === "open").length}টি খোলা কাজ
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("shops")}
                  className="bg-amber-50 hover:bg-amber-100 border border-amber-200 p-3.5 rounded-2xl text-left transition"
                >
                  <p className="font-extrabold text-amber-900 text-sm">নির্মাণসামগ্রীর দোকান</p>
                  <p className="text-xs text-amber-700 mt-0.5">{shops.length}টি দোকান</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) {
                      setActiveTab("profile");
                      showToast("কাজের বিজ্ঞাপন দিতে আগে অ্যাকাউন্ট খুলুন বা লগইন করুন।", "info");
                    } else {
                      setShowJobModal(true);
                    }
                  }}
                  className="bg-teal-700 hover:bg-teal-800 text-white p-3.5 rounded-2xl text-left transition shadow-sm"
                >
                  <p className="font-extrabold text-sm">কাজের বিজ্ঞাপন দিন</p>
                  <p className="text-xs text-teal-100 mt-0.5">মালিক/গ্রাহক ফ্রি</p>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-extrabold text-slate-900">সাম্প্রতিক কাজের বিজ্ঞাপন</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab("jobs")}
                  className="text-xs font-bold text-emerald-700 hover:underline"
                >
                  সব দেখুন →
                </button>
              </div>

              {jobs.filter((j) => j.status === "open").slice(0, 3).length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                  এই মুহূর্তে কোনো নতুন কাজের বিজ্ঞাপন নেই।
                </p>
              ) : (
                <div className="space-y-3">
                  {jobs
                    .filter((j) => j.status === "open")
                    .slice(0, 3)
                    .map((job) => (
                      <div
                        key={job.id}
                        className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <span className="inline-block bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                            {job.category}
                          </span>
                          <h4 className="font-bold text-slate-900 mt-1">{job.title}</h4>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {job.areaDetail ? `${job.areaDetail}, ` : ""}
                            {job.upazila}, {job.district}, {job.division}
                          </p>
                        </div>
                        <a
                          href={`tel:${cleanPhone(job.contactPhone)}`}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-4 py-2 rounded-xl text-xs text-center shrink-0"
                        >
                          কল করুন
                        </a>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
            {activeTab === "jobs" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">কাজের বিজ্ঞাপনসমূহ</h2>
                <p className="text-xs text-slate-600">
                  কাজের বিজ্ঞাপন দেখুন এবং সরাসরি ফোনে কথা বলুন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    setActiveTab("profile");
                    showToast("বিজ্ঞাপন দিতে আগে লগইন বা অ্যাকাউন্ট খুলুন।", "info");
                  } else {
                    setShowJobModal(true);
                  }
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs"
              >
                + নতুন কাজের বিজ্ঞাপন
              </button>
            </div>

            {jobs.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-slate-500 text-sm border border-slate-200">
                এখনো কোনো কাজের বিজ্ঞাপন দেওয়া হয়নি।
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {jobs.map((job) => {
                  const isOwnerOfPost =
                    currentUser &&
                    cleanPhone(job.ownerPhone || job.contactPhone) === cleanPhone(currentUser.phone);

                  return (
                    <div
                      key={job.id}
                      className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-1 rounded-full">
                            {job.category}
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                              job.status === "open"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {job.status === "open" ? "কাজ চলছে / খোলা" : "কাজ সম্পন্ন"}
                          </span>
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900 mt-2">{job.title}</h3>
                        {job.professionNeeded && (
                          <p className="text-xs font-semibold text-teal-800 mt-0.5">
                            প্রয়োজনীয় পেশা: {job.professionNeeded}
                          </p>
                        )}
                        <p className="text-sm text-slate-700 mt-2 whitespace-pre-line">{job.description}</p>

                        <div className="mt-3 text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-xl">
                          <p>
                            <strong>ঠিকানা:</strong> {job.areaDetail ? `${job.areaDetail}, ` : ""}
                            {job.upazila}, {job.district}, {job.division}
                          </p>
                          {job.budget && (
                            <p>
                              <strong>বাজেট / দর:</strong> {job.budget}
                            </p>
                          )}
                          {job.startDate && (
                            <p>
                              <strong>কাজ শুরুর তারিখ:</strong> {job.startDate}
                            </p>
                          )}
                          <p>
                            <strong>বিজ্ঞাপনদাতা:</strong> {job.ownerName} ({job.contactPhone})
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        {job.status === "open" && (
                          <a
                            href={`tel:${cleanPhone(job.contactPhone)}`}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-4 rounded-xl text-xs text-center"
                          >
                            কল করুন ({job.contactPhone})
                          </a>
                        )}

                        {isOwnerOfPost && job.status === "open" && (
                          <button
                            type="button"
                            onClick={() => handleCloseJob(job.id)}
                            className="bg-slate-800 hover:bg-slate-900 text-white font-bold py-2.5 px-3 rounded-xl text-xs"
                          >
                            কাজ সম্পন্ন / বন্ধ করুন
                          </button>
                        )}

                        {isOwnerOfPost && (
                          <button
                            type="button"
                            onClick={() => handleDeleteJob(job)}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-3 rounded-xl text-xs"
                          >
                            পোস্টটি ডিলিট করুন
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              type: "job",
                              id: job.id,
                              name: job.title,
                              phone: job.contactPhone,
                            })
                          }
                          className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold py-2.5 px-3 rounded-xl text-xs"
                        >
                          রিপোর্ট
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "providers" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                মিস্ত্রি ও দোকানদার (নির্মাণ সামগ্রী বিক্রেতা) খুঁজুন
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={searchProf}
                  onChange={(e) => setSearchProf(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value="">সকল পেশা</option>
                  {SERVICE_PROVIDER_PROFESSIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>

                <select
                  value={searchDiv}
                  onChange={(e) => {
                    setSearchDiv(e.target.value);
                    setSearchDist("");
                    setSearchUpazila("");
                  }}
                  className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value="">সকল বিভাগ</option>
                  {Object.keys(BANGLADESH_LOCATIONS).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                <select
                  value={searchDist}
                  onChange={(e) => {
                    setSearchDist(e.target.value);
                    setSearchUpazila("");
                  }}
                  disabled={!searchDiv}
                  className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white disabled:bg-slate-100"
                >
                  <option value="">সকল জেলা</option>
                  {searchDistricts.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>

                <select
                  value={searchUpazila}
                  onChange={(e) => setSearchUpazila(e.target.value)}
                  disabled={!searchDist}
                  className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white disabled:bg-slate-100"
                >
                  <option value="">সকল উপজেলা/থানা</option>
                  {searchUpazilas.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={searchUnionOrWard}
                  onChange={(e) => setSearchUnionOrWard(e.target.value)}
                  placeholder="ইউনিয়ন বা ওয়ার্ড লিখুন"
                  className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                />

                <input
                  type="text"
                  value={searchArea}
                  onChange={(e) => setSearchArea(e.target.value)}
                  placeholder="গ্রাম বা মহল্লার নাম লিখুন"
                  className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            {filteredProviders.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-slate-500 text-sm border border-slate-200">
                এই অনুযায়ী সক্রিয় কোনো মিস্ত্রি বা দোকানদার পাওয়া যায়নি।
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProviders.map((prov) => (
                  <div
                    key={prov.id || prov.uid || prov.phone}
                    className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-base">
                            {prov.fullName}
                          </h3>
                          <p className="text-xs font-bold text-emerald-700">{prov.profession}</p>
                        </div>

                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                            prov.lookingForWork
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          কাজ খুঁজছি: {prov.lookingForWork ? "ON (চালু)" : "OFF (বন্ধ)"}
                        </span>
                      </div>

                      {prov.experience && (
                        <p className="text-xs text-slate-700 mt-2">
                          <strong>অভিজ্ঞতা:</strong> {prov.experience}
                        </p>
                      )}

                      <p className="text-xs text-slate-600 mt-2">
                        <strong>ঠিকানা:</strong>{" "}
                        {[
                          prov.villageOrMoholla,
                          prov.unionOrWard,
                          prov.upazila,
                          prov.district,
                          prov.division,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <a
                        href={`tel:${cleanPhone(prov.phone)}`}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3 px-4 rounded-xl text-xs text-center"
                      >
                        কল করুন ({prov.phone})
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          setReportTarget({
                            type: "provider",
                            id: prov.id || prov.uid || prov.phone,
                            name: prov.fullName,
                            phone: prov.phone,
                          })
                        }
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold py-3 px-3 rounded-xl text-xs"
                      >
                        রিপোর্ট
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
                              {activeTab === "shops" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900">নির্মাণসামগ্রীর দোকান খুঁজুন</h2>
              <p className="text-xs text-slate-600">
                পণ্য সামগ্রী, জেলা এবং উপজেলা সিলেক্ট করে দোকান ও বিক্রেতার তথ্য দেখুন।
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={shopFilterCat}
                  onChange={(e) => setShopFilterCat(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value="">সকল পণ্য সামগ্রী</option>
                  {MATERIAL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  value={shopFilterDistrict}
                  onChange={(e) => {
                    setShopFilterDistrict(e.target.value);
                    setShopFilterUpazila("");
                  }}
                  className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                >
                  <option value="">সকল জেলা</option>
                  {ALL_DISTRICTS.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>

                <select
                  value={shopFilterUpazila}
                  onChange={(e) => setShopFilterUpazila(e.target.value)}
                  disabled={!shopFilterDistrict}
                  className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white disabled:bg-slate-100"
                >
                  <option value="">সকল উপজেলা</option>
                  {shopUpazilaOptions.map((upa) => (
                    <option key={upa} value={upa}>
                      {upa}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredShops.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-slate-500 text-sm border border-slate-200">
                এই অনুযায়ী কোনো নির্মাণসামগ্রীর দোকান পাওয়া যায়নি।
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredShops.map((shop) => (
                  <div
                    key={shop.id}
                    className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-amber-800">
                        বিক্রেতার নাম: {shop.ownerName}
                      </p>
                      <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                        দোকানের নাম: {shop.shopName}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">
                        <strong>মোবাইল নম্বর:</strong> {shop.ownerPhone}
                      </p>

                      <p className="text-xs font-bold text-slate-700 mt-2">
                        পণ্য সামগ্রী ({(shop.categories || []).length}টি):
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {(shop.categories || []).map((cat) => (
                          <span
                            key={cat}
                            className="bg-amber-100 text-amber-900 text-[11px] font-bold px-2 py-0.5 rounded-full"
                          >
                            {cat}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-slate-600 mt-2.5">
                        <strong>ঠিকানা:</strong>{" "}
                        {[
                          shop.villageOrMoholla,
                          shop.unionOrWard,
                          shop.upazila,
                          shop.district,
                          shop.division || findDivisionByDistrict(shop.district),
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>

                    <a
                      href={`tel:${cleanPhone(shop.ownerPhone)}`}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3 px-4 rounded-xl text-xs text-center shadow-sm"
                    >
                      কল করুন ({shop.ownerPhone})
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "profile" && (
          <div className="space-y-5">
            {currentUser ? (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">{currentUser.fullName}</h2>
                    <p className="text-xs text-slate-600">
                      {currentUser.accountType === "owner"
                        ? "মালিক / গ্রাহক (ফ্রি অ্যাকাউন্ট)"
                                              : `মিস্ত্রি ও দোকানদার (নির্মাণ সামগ্রী বিক্রেতা) • ${currentUser.profession}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-3.5 py-2 rounded-xl text-xs"
                    >
                      লগআউট
                    </button>
                    {currentUser?.accountType === "provider" && (
                      <button
                        type="button"
                        onClick={handleDeleteOwnAccount}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-3.5 py-2 rounded-xl text-xs border border-rose-200"
                      >
                        অ্যাকাউন্ট ডিলিট করুন
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <span className="text-xs text-slate-500 block">মোবাইল নম্বর</span>
                    <span className="font-bold">{currentUser.phone}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl">
                    <span className="text-xs text-slate-500 block">সদস্যপদ অবস্থা</span>
                    <span className="font-bold text-emerald-700">{membership.statusText}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl sm:col-span-2">
                    <span className="text-xs text-slate-500 block">
                      ঠিকানা ({currentUser.areaType})
                    </span>
                    <span className="font-semibold">
                      {[
                        currentUser.villageOrMoholla,
                        currentUser.unionOrWard,
                        currentUser.upazila,
                        currentUser.district,
                        currentUser.division,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>
                </div>

                {currentUser.accountType === "provider" &&
                  (currentUserShop || currentUser.shopName || (currentUser.shopCategories || []).length > 0) && (
                    <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-2xl space-y-2">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        দোকান ও পণ্য সামগ্রীর তথ্য
                      </h3>
                      <p className="text-xs text-slate-800">
                        <strong>দোকানের নাম:</strong>{" "}
                        {currentUserShop?.shopName || currentUser.shopName || "নির্ধারিত নয়"}
                      </p>
                      {(() => {
                        const cats =
                          currentUserShop?.categories || currentUser.shopCategories || [];
                        return (
                          <div>
                            <p className="text-xs font-bold text-amber-900">
                              নির্বাচিত পণ্য সামগ্রীর সংখ্যা: {cats.length}টি
                            </p>
                            {cats.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-1.5">
                                {cats.map((cat) => (
                                  <span
                                    key={cat}
                                    className="bg-amber-100 text-amber-950 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-amber-300"
                                  >
                                    {cat}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  )}

                {currentUser.accountType === "provider" && (
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleToggleLookingForWork}
                      className={`px-4 py-2.5 rounded-xl text-xs font-extrabold ${
                        currentUser.lookingForWork
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-300 text-slate-800"
                      }`}
                    >
                      আমি কাজ খুঁজছি: {currentUser.lookingForWork ? "ON (চালু)" : "OFF (বন্ধ)"}
                    </button>

                    {!currentUser.isPermanentFree && (
                      <button
                        type="button"
                        onClick={() => setShowPaymentModal(true)}
                        className="bg-pink-600 hover:bg-pink-700 text-white px-4 py-2.5 rounded-xl text-xs font-extrabold"
                      >
                        বিকাশ / নগদ পেমেন্ট ({settings.subscriptionFee} টাকা / {settings.subscriptionDays} দিন)
                      </button>
                    )}
                  </div>
                )}

                {currentUser.accountType === "provider" && !currentUser.isPermanentFree && (
                  <div className="pt-3 border-t space-y-3">
                    <div className="bg-pink-50 border border-pink-200 p-3 rounded-xl text-xs">
                      <p className="font-extrabold text-pink-900">
                        পেমেন্ট নম্বর — বিকাশ: {settings.bkashNumber} • নগদ: {settings.nagadNumber}
                      </p>
                      <p className="text-pink-800 mt-0.5">
                        {settings.subscriptionFee} টাকা Send Money করে TrxID জমা দিন।
                      </p>
                    </div>

                    <h3 className="text-sm font-extrabold text-slate-800">আমার পেমেন্টসমূহ</h3>
                    {payments.filter((p) => cleanPhone(p.userPhone) === cleanPhone(currentUser.phone)).length ===
                    0 ? (
                      <p className="text-xs text-slate-500">এখনো কোনো পেমেন্ট জমা দেওয়া হয়নি।</p>
                    ) : (
                      <div className="space-y-2">
                        {payments
                          .filter((p) => cleanPhone(p.userPhone) === cleanPhone(currentUser.phone))
                          .map((pay) => (
                            <div
                              key={pay.id}
                              className="bg-slate-50 p-3 rounded-xl text-xs flex items-center justify-between"
                            >
                              <div>
                                <p className="font-bold">
                                  {pay.method?.toUpperCase()} • TrxID: {pay.trxId}
                                </p>
                                <p className="text-slate-600">
                                  {pay.amount} টাকা • {pay.days} দিন
                                </p>
                              </div>
                              <span
                                className={`font-bold px-2.5 py-1 rounded-full ${
                                  pay.status === "approved"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : pay.status === "rejected"
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {pay.status === "approved"
                                  ? "অনুমোদিত"
                                  : pay.status === "rejected"
                                  ? "বাতিল"
                                  : "অপেক্ষমাণ"}
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
                              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4">
                <div className="flex gap-2 border-b pb-3">
                  <button
                    type="button"
                    onClick={() => setAuthMode("login")}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold ${
                      authMode === "login"
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    লগইন করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode("register")}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold ${
                      authMode === "register"
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    নতুন অ্যাকাউন্ট খুলুন
                  </button>
                </div>

                {authMode === "login" ? (
                  <form onSubmit={handleLoginByPhone} className="space-y-3">
                    <h2 className="text-base font-extrabold text-slate-900">
                      মোবাইল নম্বর দিয়ে লগইন করুন
                    </h2>
                    <input
                      type="tel"
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value)}
                      placeholder="০১XXXXXXXXX"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 rounded-xl text-sm"
                    >
                      লগইন
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegister} className="space-y-3">
                    <h2 className="text-base font-extrabold text-slate-900">নতুন রেজিস্ট্রেশন</h2>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRegAccountType("owner")}
                        className={`py-2.5 rounded-xl text-xs font-extrabold border ${
                          regAccountType === "owner"
                            ? "bg-emerald-50 border-emerald-600 text-emerald-900"
                            : "bg-white border-slate-300 text-slate-700"
                        }`}
                      >
                        মালিক / গ্রাহক (ফ্রি)
                      </button>
                      <button
                        type="button"
                        onClick={() => setRegAccountType("provider")}
                        className={`py-2.5 rounded-xl text-xs font-extrabold border ${
                          regAccountType === "provider"
                            ? "bg-emerald-50 border-emerald-600 text-emerald-900"
                            : "bg-white border-slate-300 text-slate-700"
                        }`}
                      >
                        মিস্ত্রি / দোকানদার (নির্মাণ সামগ্রী বিক্রেতা)
                      </button>
                    </div>

                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="আপনার নাম *"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                    />

                    <input
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="মোবাইল নম্বর (০১XXXXXXXXX) *"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                    />

                    

                        <div className="border-t pt-3 space-y-2">
                          <p className="text-xs font-extrabold text-slate-800">
                            নির্মাণসামগ্রীর দোকান থাকলে নাম ও পণ্য সিলেক্ট করুন
                          </p>
                          <input
                            
                            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                          />

                          <p className="text-xs font-bold text-amber-900">
                            নির্বাচিত পণ্য সামগ্রী: {regShopCategories.length}টি
                          </p>

                          <div className="flex flex-wrap gap-1.5">
                            {MATERIAL_CATEGORIES.map((cat) => {
                              const active = regShopCategories.includes(cat);
                              return (
                                <button
                                  key={cat}
                                  type="button"
                             type="text"
              value={regShopName}
              onChange={(e) => setRegShopName(e.target.value)}
              placeholder="দোকানের নাম"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />

      {regAccountType === "provider" && !regShopName.trim() && regShopCategories.length === 0 && (
        <>
          <select
            value={regProfession}
            onChange={(e) => setRegProfession(e.target.value)}
            className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
          >
            {SERVICE_PROVIDER_PROFESSIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={regExperience}
            onChange={(e) => setRegExperience(e.target.value)}
            placeholder="অভিজ্ঞতা (যেমন: ৫ বছর)"
            className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
          />
        </>
      )}
                   onClick={() => toggleShopCategory(cat)}
                                  className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                                    active
                                      ? "bg-amber-500 text-slate-950 border-amber-600"
                                      : "bg-slate-50 text-slate-700 border-slate-300"
                                  }`}
                                >
                                  {cat}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={regDivision}
                        onChange={(e) => {
                          setRegDivision(e.target.value);
                          setRegDistrict("");
                          setRegUpazila("");
                        }}
                        className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                      >
                        <option value="">বিভাগ *</option>
                        {Object.keys(BANGLADESH_LOCATIONS).map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>

                      <select
                        value={regDistrict}
                        onChange={(e) => {
                          setRegDistrict(e.target.value);
                          setRegUpazila("");
                        }}
                        disabled={!regDivision}
                        className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white disabled:bg-slate-100"
                      >
                        <option value="">জেলা *</option>
                        {regDistricts.map((dist) => (
                          <option key={dist} value={dist}>
                            {dist}
                          </option>
                        ))}
                      </select>

                      <select
                        value={regUpazila}
                        onChange={(e) => setRegUpazila(e.target.value)}
                        disabled={!regDistrict}
                        className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white disabled:bg-slate-100"
                      >
                        <option value="">উপজেলা/থানা *</option>
                        {regUpazilas.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={regAreaType}
                        onChange={(e) => {
                          setRegAreaType(e.target.value);
                          setRegUnionOrWard("");
                        }}
                        className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                      >
                        <option value="গ্রাম/ইউনিয়ন">গ্রাম/ইউনিয়ন</option>
                        <option value="শহর/ওয়ার্ড">শহর/ওয়ার্ড</option>
                      </select>

                      {regAreaType === "শহর/ওয়ার্ড" ? (
                        <select
                          value={regUnionOrWard}
                          onChange={(e) => setRegUnionOrWard(e.target.value)}
                          className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
                        >
                          <option value="">ওয়ার্ড নির্বাচন করুন</option>
                          {WARD_OPTIONS.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={regUnionOrWard}
                          onChange={(e) => setRegUnionOrWard(e.target.value)}
                          placeholder="ইউনিয়নের নাম"
                          className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                        />
                      )}
                    </div>

                    <input
                      type="text"
                      value={regVillageOrMoholla}
                      onChange={(e) => setRegVillageOrMoholla(e.target.value)}
                      placeholder="গ্রাম বা মহল্লার নাম"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                    />

                    <button
                      type="submit"
                      disabled={submittingAuth}
                      className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3 rounded-xl text-sm disabled:opacity-60"
                    >
                      {submittingAuth ? "অ্যাকাউন্ট তৈরি হচ্ছে..." : "রেজিস্ট্রেশন সম্পন্ন করুন"}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
                           {activeTab === "admin" && (
          <div className="space-y-4">
            {!isAdminAuthenticated ? (
              <form
                onSubmit={handleAdminLogin}
                className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 max-w-md mx-auto space-y-3"
              >
                <h2 className="text-lg font-extrabold text-slate-900">অ্যাডমিন লগইন</h2>
                <p className="text-xs text-slate-600">
                  অ্যাডমিন প্যানেলে প্রবেশ করতে নম্বর, PIN এবং যাচাই কোড দিন।
                </p>

                <input
                  type="tel"
                  value={adminPhoneInput}
                  onChange={(e) => setAdminPhoneInput(e.target.value)}
                  placeholder="অ্যাডমিন মোবাইল নম্বর"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                />

                <input
                  type="password"
                  value={adminPinInput}
                  onChange={(e) => setAdminPinInput(e.target.value)}
                  placeholder="অ্যাডমিন PIN"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                />

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={adminOtpInput}
                    onChange={(e) => setAdminOtpInput(e.target.value)}
                    placeholder="OTP কোড"
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleSendAdminOtp}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold px-3 rounded-xl text-xs shrink-0"
                  >
                    OTP নিন
                  </button>
                </div>

                {generatedOtp && (
                  <p className="text-xs font-bold text-emerald-700 bg-emerald-50 p-2 rounded-lg">
                    সিস্টেম OTP: {generatedOtp}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-950 text-white font-extrabold py-2.5 rounded-xl text-sm"
                >
                  অ্যাডমিন প্যানেলে প্রবেশ করুন
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "overview", label: "ওভারভিউ" },
                      {
                        id: "payments",
                        label: `পেমেন্ট (${payments.filter((p) => p.status === "pending").length})`,
                      },
                      { id: "providers", label: `প্রোভাইডার (${providersList.length})` },
                      { id: "owners", label: `মালিক (${ownersList.length})` },
                      { id: "reports", label: `রিপোর্ট (${reports.length})` },
                      { id: "settings", label: "সেটিংস" },
                      { id: "logs", label: "অডিট লগ" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAdminSubTab(t.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${
                          adminSubTab === t.id
                            ? "bg-emerald-700 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsAdminAuthenticated(false)}
                    className="bg-rose-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
                  >
                    লক করুন
                  </button>
                </div>

                {adminSubTab === "overview" && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200">
                      <p className="text-xs text-slate-500">মোট প্রোভাইডার</p>
                      <p className="text-xl font-extrabold text-slate-900 mt-1">
                        {providersList.length}
                      </p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200">
                      <p className="text-xs text-slate-500">মালিক / গ্রাহক</p>
                      <p className="text-xl font-extrabold text-slate-900 mt-1">
                        {ownersList.length}
                      </p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200">
                      <p className="text-xs text-slate-500">মোট বিজ্ঞাপন</p>
                      <p className="text-xl font-extrabold text-slate-900 mt-1">{jobs.length}</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200">
                      <p className="text-xs text-slate-500">মেয়াদোত্তীর্ণ প্রোভাইডার</p>
                      <p className="text-xl font-extrabold text-rose-700 mt-1">
                        {expiredProvidersList.length}
                      </p>
                    </div>
                  </div>
                )}

                {adminSubTab === "payments" && (
                  <div className="space-y-3">
                    {payments.length === 0 ? (
                      <div className="bg-white p-6 rounded-2xl text-center text-sm text-slate-500 border">
                        কোনো পেমেন্ট রেকর্ড নেই।
                      </div>
                    ) : (
                      payments.map((pay) => (
                        <div
                          key={pay.id}
                          className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-extrabold text-sm text-slate-900">
                                {pay.userName} ({pay.userPhone})
                              </p>
                              <p className="text-xs text-slate-600">
                                {pay.method?.toUpperCase()} • প্রেরক: {pay.senderPhone} • TrxID:{" "}
                                <strong className="text-slate-900">{pay.trxId}</strong> • {pay.amount}{" "}
                                টাকা / {pay.days} দিন
                              </p>
                            </div>
                            <span
                              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                                pay.status === "approved"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : pay.status === "rejected"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {pay.status}
                            </span>
                          </div>

                          {pay.status === "pending" && (
                            <div className="flex gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => handleApprovePayment(pay)}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs"
                              >
                                অনুমোদন করুন
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectPayment(pay)}
                                className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2 rounded-xl text-xs"
                              >
                                বাতিল করুন
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {adminSubTab === "providers" && (
                  <div className="space-y-3">
                    {providersList.map((u) => {
                      const st = getMembershipStatus(u);
                      return (
                        <div
                          key={u.id || u.uid || u.phone}
                          className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-extrabold text-sm text-slate-900">
                              {u.fullName} ({u.phone})
                            </p>
                            <p className="text-xs text-slate-600">
                              {u.profession} • {u.upazila}, {u.district} •{" "}
                              <span className="font-bold text-emerald-700">{st.statusText}</span>
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleAdminToggleMembership(u, settings.subscriptionDays || 90)
                              }
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
                            >
                              {st.isActive && !u.isPermanentFree ? "মেয়াদ বন্ধ করুন" : "মেয়াদ চালু করুন"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminToggleBlock(u)}
                              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-3 py-1.5 rounded-xl text-xs"
                            >
                              {u.isBlocked ? "আনব্লক" : "ব্লক"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdminDeleteUser(u)}
                              className="bg-rose-600 hover:bg-rose-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
                            >
                              ডিলিট
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {adminSubTab === "owners" && (
                  <div className="space-y-3">
                    {ownersList.map((u) => (
                      <div
                        key={u.id || u.uid || u.phone}
                        className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-extrabold text-sm text-slate-900">
                            {u.fullName} ({u.phone})
                          </p>
                          <p className="text-xs text-slate-600">
                            {u.upazila}, {u.district}, {u.division}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleAdminToggleBlock(u)}
                            className="bg-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-xl text-xs"
                          >
                            {u.isBlocked ? "আনব্লক" : "ব্লক"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdminDeleteUser(u)}
                            className="bg-rose-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
                          >
                            ডিলিট
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {adminSubTab === "reports" && (
                  <div className="space-y-3">
                    {reports.length === 0 ? (
                      <div className="bg-white p-6 rounded-2xl text-center text-sm text-slate-500 border">
                        কোনো রিপোর্ট নেই।
                      </div>
                    ) : (
                      reports.map((rep) => (
                        <div
                          key={rep.id}
                          className="bg-white p-4 rounded-2xl border border-slate-200 text-xs space-y-1"
                        >
                          <p className="font-extrabold text-sm text-rose-700">
                            {rep.targetName} ({rep.targetType})
                          </p>
                          <p className="text-slate-700">কারণ: {rep.reason}</p>
                          <p className="text-slate-500">
                            রিপোর্টার: {rep.reporterPhone} • নম্বর: {rep.targetPhone || "নেই"}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {adminSubTab === "settings" && (
                  <form
                    onSubmit={handleSaveSettings}
                    className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3"
                  >
                    <h3 className="text-sm font-extrabold text-slate-900">সিস্টেম ও পেমেন্ট সেটিংস</h3>
                    <div>
                      <label className="text-xs font-bold block mb-1">বিকাশ নম্বর</label>
                      <input
                        type="text"
                        value={editSettings.bkashNumber}
                        onChange={(e) =>
                          setEditSettings({ ...editSettings, bkashNumber: e.target.value })
                        }
                        className="w-full border rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold block mb-1">নগদ নম্বর</label>
                      <input
                        type="text"
                        value={editSettings.nagadNumber}
                        onChange={(e) =>
                          setEditSettings({ ...editSettings, nagadNumber: e.target.value })
                        }
                        className="w-full border rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs font-bold block mb-1">সদস্যপদ ফি (টাকা)</label>
                        <input
                          type="number"
                          value={editSettings.subscriptionFee}
                          onChange={(e) =>
                            setEditSettings({ ...editSettings, subscriptionFee: e.target.value })
                          }
                          className="w-full border rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">মেয়াদ (দিন)</label>
                        <input
                          type="number"
                          value={editSettings.subscriptionDays}
                          onChange={(e) =>
                            setEditSettings({ ...editSettings, subscriptionDays: e.target.value })
                          }
                          className="w-full border rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs"
                    >
                      সেটিংস সংরক্ষণ করুন
                    </button>
                  </form>
                )}

                {adminSubTab === "logs" && (
                  <div className="bg-white p-4 rounded-2xl border space-y-2">
                    <h3 className="font-extrabold text-sm">নিরাপত্তা ও কার্যক্রমের রেকর্ড (Audit Log)</h3>
                    {auditLogs.map((log) => (
                      <div key={log.id} className="border-b pb-2 text-xs">
                        <p className="font-bold">
                          {log.action} • {log.actorPhone}
                        </p>
                        <p className="text-slate-600">{log.details}</p>
                        <p className="text-slate-400">
                          {new Date(log.createdAt).toLocaleString("bn-BD")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {showJobModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateJob}
            className="bg-white rounded-2xl p-5 max-w-lg w-full space-y-3 shadow-xl my-auto"
          >
            <h3 className="text-lg font-extrabold text-slate-900">নতুন কাজের বিজ্ঞাপন দিন</h3>

            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="কাজের শিরোনাম *"
              className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={jobCategory}
                onChange={(e) => setJobCategory(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
              >
                {JOB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={jobProfessionNeeded}
                onChange={(e) => setJobProfessionNeeded(e.target.value)}
                className="border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white"
              >
                {SERVICE_PROVIDER_PROFESSIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={3}
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              placeholder="কাজের বিবরণ *"
              className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm"
            />

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={jobDivision}
                onChange={(e) => {
                  setJobDivision(e.target.value);
                  setJobDistrict("");
                  setJobUpazila("");
                }}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
              >
                <option value="">বিভাগ *</option>
                {Object.keys(BANGLADESH_LOCATIONS).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={jobDistrict}
                onChange={(e) => {
                  setJobDistrict(e.target.value);
                  setJobUpazila("");
                }}
                disabled={!jobDivision}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white disabled:bg-slate-100"
              >
                <option value="">জেলা *</option>
                {jobDistricts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>

              <select
                value={jobUpazila}
                onChange={(e) => setJobUpazila(e.target.value)}
                disabled={!jobDistrict}
                className="border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white disabled:bg-slate-100"
              >
                <option value="">উপজেলা/থানা *</option>
                {jobUpazilas.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={jobAreaDetail}
              onChange={(e) => setJobAreaDetail(e.target.value)}
              placeholder="এলাকা / গ্রাম / রোড"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={jobBudget}
                onChange={(e) => setJobBudget(e.target.value)}
                placeholder="বাজেট / দর"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={jobStartDate}
                onChange={(e) => setJobStartDate(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <input
              type="tel"
              value={jobContactPhone}
              onChange={(e) => setJobContactPhone(e.target.value)}
              placeholder="যোগাযোগের মোবাইল নম্বর *"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowJobModal(false)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={postingJob}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-5 py-2 rounded-xl text-xs"
              >
                {postingJob ? "প্রকাশ হচ্ছে..." : "বিজ্ঞাপন প্রকাশ করুন"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmitPayment}
            className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3 shadow-xl my-auto"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              সদস্যপদ পেমেন্ট ({settings.subscriptionFee} টাকা / {settings.subscriptionDays} দিন)
            </h3>

            <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-xs space-y-1">
              <p className="font-bold text-emerald-900">
                বিকাশ: {settings.bkashNumber} • নগদ: {settings.nagadNumber}
              </p>
              <p className="text-emerald-800">
                Send Money করে নিচে Transaction ID (TrxID) ও প্রেরক নম্বর দিন।
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPayMethod("bkash")}
                className={`py-2 rounded-xl text-xs font-extrabold border ${
                  payMethod === "bkash"
                    ? "bg-pink-600 text-white border-pink-600"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                বিকাশ ({settings.bkashNumber})
              </button>
              <button
                type="button"
                onClick={() => setPayMethod("nagad")}
                className={`py-2 rounded-xl text-xs font-extrabold border ${
                  payMethod === "nagad"
                    ? "bg-orange-600 text-white border-orange-600"
                    : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                নগদ ({settings.nagadNumber})
              </button>
            </div>

            <input
              type="tel"
              value={senderPhoneInput}
              onChange={(e) => setSenderPhoneInput(e.target.value)}
              placeholder="যে নম্বর থেকে টাকা পাঠিয়েছেন *"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />

            <input
              type="text"
              value={trxIdInput}
              onChange={(e) => setTrxIdInput(e.target.value)}
              placeholder="Transaction ID (TrxID) *"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm uppercase"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs"
              >
                বন্ধ করুন
              </button>
              <button
                type="submit"
                disabled={submittingPayment}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-5 py-2 rounded-xl text-xs"
              >
                {submittingPayment ? "জমা হচ্ছে..." : "পেমেন্ট জমা দিন"}
              </button>
            </div>
          </form>
        </div>
      )}

      {reportTarget && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3 shadow-xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              রিপোর্ট করুন: {reportTarget.name}
            </h3>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="অভিযোগ বা রিপোর্টের কারণ লিখুন *"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="bg-slate-200 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={submittingReport}
                className="bg-rose-600 hover:bg-rose-700 text-white font-extrabold px-4 py-2 rounded-xl text-xs"
              >
                {submittingReport ? "পাঠানো হচ্ছে..." : "রিপোর্ট পাঠান"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showTermsModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3 shadow-xl">
            <h3 className="text-base font-extrabold text-slate-900">ব্যবহারের শর্তাবলি</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              নির্মাণ জোন প্ল্যাটফর্মে সঠিক তথ্য ও ঠিকানা ব্যবহার করুন। প্রতারণা বা ভুয়া তথ্য দিলে অ্যাকাউন্ট ব্লক বা ডিলিট করা হতে পারে।
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="bg-slate-900 text-white font-bold px-4 py-2 rounded-xl text-xs"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 shadow-lg z-30">
        <div className="max-w-5xl mx-auto grid grid-cols-6 text-center">
          {[
            { id: "home", label: "হোম" },
            { id: "providers", label: "মিস্ত্রি" },
            { id: "jobs", label: "কাজ" },
            { id: "shops", label: "দোকান" },
            { id: "profile", label: "প্রোফাইল" },
            { id: "admin", label: "অ্যাডমিন" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 text-xs font-extrabold transition ${
                activeTab === tab.id
                  ? "text-emerald-700 bg-emerald-50 border-t-2 border-emerald-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
                    }
                
