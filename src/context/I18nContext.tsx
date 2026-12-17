import React, { createContext, useContext, useMemo } from 'react';
import langEn from '../data/lang-en.json';
import langBn from '../data/lang-bn.json';
import type { LocaleCode } from '../types/dashboard';

const TRANSLATIONS: Record<LocaleCode, Record<string, string>> = {
  en: langEn as Record<string, string>,
  bn: {
    ...(langBn as Record<string, string>),
    'Your Plan': 'আপনার প্ল্যান',
    'Points left for orders and calls': 'অর্ডার ও কলের জন্য বাকি পয়েন্ট',
    'Collapse': 'ছোট করুন',
    'Expand': 'বড় করুন',
    'Shop view - full access': 'শপ ভিউ - সম্পূর্ণ অ্যাক্সেস',
    'Platform Admin': 'প্ল্যাটফর্ম অ্যাডমিন',
    'Not a shop': 'কোনো শপ নয়',
    'Locked - finish your store setup first': 'লক করা আছে - আগে আপনার স্টোর সেটআপ শেষ করুন',
    'Store Setup': 'স্টোর সেটআপ',
    'Common questions': 'সাধারণ প্রশ্ন',
    'Quick help, straight from your own settings': 'আপনার সেটিংস থেকে দ্রুত সাহায্য',
    'Type a question…': 'প্রশ্ন লিখুন…',
    'No notifications yet': 'এখনও কোনো নোটিফিকেশন নেই',
    'Exit view': 'ভিউ থেকে বের হন',
    'You are working in this shop as its owner': 'আপনি এই শপের মালিক হিসেবে কাজ করছেন',
    'minutes left': 'মিনিট বাকি',
    'See Points & Billing': 'পয়েন্ট ও বিলিং দেখুন',
    'Done': 'সম্পন্ন',
    'Print Invoice': 'ইনভয়েস প্রিন্ট',
    'Print Packing Slip': 'প্যাকিং স্লিপ প্রিন্ট',
    'Print the paper for the parcel:': 'পার্সেলের কাগজ প্রিন্ট করুন:',
    'Tracking:': 'ট্র্যাকিং:',
    'Total Revenue': 'মোট রেভিনিউ',
    'Before Scalenow Bd': 'Scalenow Bd-এর আগে',
    'Your store history from before connecting. The numbers above count only after connecting.': 'যুক্ত হওয়ার আগের আপনার স্টোরের ইতিহাস। উপরের হিসাবগুলো শুধু যুক্ত হওয়ার পরের।',
    'Order Value': 'অর্ডার মূল্য',
    'orders per hour': 'প্রতি ঘণ্টায় অর্ডার',
    'No campaign data': 'কোনো ক্যাম্পেইন ডেটা নেই',
    'Ad Spend Vs Profit': 'অ্যাড খরচ বনাম লাভ',
    'Hourly Order Heatmap': 'ঘণ্টাভিত্তিক অর্ডার হিটম্যাপ',
    'Live Activity Feed': 'লাইভ কার্যক্রম',
    'Orders by Date Basis': 'তারিখ অনুযায়ী অর্ডার',
    'Web Orders / Incomplete': 'ওয়েব অর্ডার / অসম্পূর্ণ',
  },
};

interface I18nContextValue {
  locale: LocaleCode;
  t: (key: string, replacements?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  t: (key) => key,
});

export function I18nProvider({
  locale,
  children,
}: {
  locale: LocaleCode;
  children: React.ReactNode;
}) {
  const value = useMemo<I18nContextValue>(() => {
    const dict = TRANSLATIONS[locale] ?? {};
    return {
      locale,
      t: (key: string, replacements?: Record<string, string | number>) => {
        let out = dict[key] ?? key;
        if (replacements) {
          for (const [k, v] of Object.entries(replacements)) {
            out = out.replaceAll(`:${k}`, String(v));
          }
        }
        return out;
      },
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
