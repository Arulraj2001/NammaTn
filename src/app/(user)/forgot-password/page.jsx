"use client";
import React, { Suspense } from 'react';
import nextDynamic from 'next/dynamic';

const ForgotPassword = nextDynamic(() => import('@/views/ForgotPassword'), { ssr: false });

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center"><div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin" /></div>}>
      <ForgotPassword />
    </Suspense>
  );
}
