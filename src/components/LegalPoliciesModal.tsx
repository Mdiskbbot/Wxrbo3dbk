/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, Scale, FileText, Lock, Mail, ExternalLink, X, AlertOctagon } from 'lucide-react';

interface LegalPoliciesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'disclaimer' | 'terms' | 'privacy' | 'contact';
}

export default function LegalPoliciesModal({
  isOpen,
  onClose,
  initialTab = 'disclaimer'
}: LegalPoliciesModalProps) {
  const [activeTab, setActiveTab] = useState<'disclaimer' | 'terms' | 'privacy' | 'contact'>(initialTab);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-3xl w-full overflow-hidden flex flex-col my-auto max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded-lg flex items-center justify-center">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-extrabold text-base sm:text-lg text-white">
                Legal Notice, Terms & Compliance
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                DescriptoPro — Banking & Regulatory Exam Simulator
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 p-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-slate-100 border-b border-slate-200 px-4 pt-2 flex items-center gap-1 overflow-x-auto select-none">
          <button
            onClick={() => setActiveTab('disclaimer')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 cursor-pointer border-b-2 whitespace-nowrap ${
              activeTab === 'disclaimer'
                ? 'bg-white text-blue-900 border-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-200/60'
            }`}
          >
            <AlertOctagon className="w-3.5 h-3.5 text-amber-600" /> Statutory Disclaimer
          </button>

          <button
            onClick={() => setActiveTab('terms')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 cursor-pointer border-b-2 whitespace-nowrap ${
              activeTab === 'terms'
                ? 'bg-white text-blue-900 border-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-200/60'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" /> Terms of Service
          </button>

          <button
            onClick={() => setActiveTab('privacy')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 cursor-pointer border-b-2 whitespace-nowrap ${
              activeTab === 'privacy'
                ? 'bg-white text-blue-900 border-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-200/60'
            }`}
          >
            <Lock className="w-3.5 h-3.5 text-emerald-600" /> Privacy & Data Safety
          </button>

          <button
            onClick={() => setActiveTab('contact')}
            className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-colors flex items-center gap-1.5 cursor-pointer border-b-2 whitespace-nowrap ${
              activeTab === 'contact'
                ? 'bg-white text-blue-900 border-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 border-transparent hover:bg-slate-200/60'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-purple-600" /> Developer & Support
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-5 sm:p-6 text-slate-700 text-xs sm:text-sm leading-relaxed overflow-y-auto space-y-4 max-h-[60vh]">
          
          {/* TAB 1: NON-AFFILIATION & TRADEMARK DISCLAIMER */}
          {activeTab === 'disclaimer' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg text-amber-950 font-medium text-xs leading-relaxed">
                <strong>IMPORTANT NOTICE ON NON-AFFILIATION AND INTELLECTUAL PROPERTY:</strong>
                <p className="mt-1">
                  DescriptoPro is an independent, non-governmental, third-party computer-based testing (CBT) typing simulator and practice platform built solely for candidate self-assessment and educational preparation.
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1">
                  1. Declaration of Non-Affiliation
                </h4>
                <p>
                  DescriptoPro is <strong>NOT affiliated, associated, authorized, endorsed by, or in any way officially connected with</strong>:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li><strong>Reserve Bank of India (RBI)</strong> or any of its official bodies.</li>
                  <li><strong>Institute of Banking Personnel Selection (IBPS)</strong>.</li>
                  <li><strong>State Bank of India (SBI)</strong>.</li>
                  <li><strong>Tata Consultancy Services (TCS)</strong> or <strong>TCS iON</strong>.</li>
                  <li>Securities and Exchange Board of India (SEBI), NABARD, or IRDAI.</li>
                </ul>
                <p>
                  All official recruiting bodies, notifications, and results are published exclusively on their respective official portals (e.g., rbi.org.in, ibps.in, sbi.co.in).
                </p>

                <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1 pt-2">
                  2. Nominative Fair Use of Trademarks
                </h4>
                <p>
                  Any product names, acronyms, logos, brands, and other trademarks or images featured or referred to within the DescriptoPro platform (such as "RBI Grade B", "IBPS PO", "SBI PO", "TCS iON CBT") are the property of their respective trademark holders.
                </p>
                <p>
                  These trademark holders do not sponsor, endorse, or approve DescriptoPro. Their inclusion on this website is strictly under the doctrine of <em>Nominative Fair Use</em> to inform users about the compatibility and exam pattern simulated by this software tool.
                </p>

                <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1 pt-2">
                  3. User Responsibility & No Guarantee
                </h4>
                <p>
                  While DescriptoPro strives to replicate real CBT exam layouts and evaluation rubrics accurately, success on this platform does not guarantee admission or selection in official examinations. Practice prompts are curated mock materials or user-submitted questions.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: TERMS OF SERVICE */}
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1">
                1. Acceptance of Terms
              </h4>
              <p>
                By using DescriptoPro, you agree to comply with and be bound by these Terms of Service. If you do not agree to these terms, please refrain from using the platform.
              </p>

              <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1 pt-2">
                2. Educational Purpose
              </h4>
              <p>
                This application is provided strictly for personal practice, descriptive essay writing, and typing speed enhancement under timed exam environments. Commercial distribution or unauthorized resale of this platform's code is prohibited.
              </p>

              <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1 pt-2">
                3. Limitation of Liability
              </h4>
              <p>
                Under no circumstances shall the developer or owner of DescriptoPro be held liable for any direct, indirect, incidental, special, or consequential damages resulting from the use or inability to use this simulation tool, or for any discrepancies in actual exam scoring.
              </p>

              <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1 pt-2">
                4. Content Integrity
              </h4>
              <p>
                Users agree not to upload or submit malicious, defamatory, or unlawful text into the essay submission engines.
              </p>
            </div>
          )}

          {/* TAB 3: PRIVACY & DATA SECURITY */}
          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-lg text-emerald-950 font-medium text-xs leading-relaxed">
                <strong>PRIVACY FIRST ARCHITECTURE:</strong>
                <p className="mt-1">
                  DescriptoPro prioritizes candidate data privacy. Your draft essays, timer statistics, and practice scores are stored securely in your web browser's local storage engine (`localStorage`).
                </p>
              </div>

              <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1">
                1. Local Storage Ownership
              </h4>
              <p>
                Your written essays and draft responses remain under your full control. We do not sell, license, or mine user-generated written responses.
              </p>

              <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1 pt-2">
                2. AI Evaluation Pipeline
              </h4>
              <p>
                When you request AI Evaluation, your response is processed securely via encrypted server API calls to compute vocabulary richness, structural coherence, and word limit compliance.
              </p>

              <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-1 pt-2">
                3. Cookie & Tracking Policy
              </h4>
              <p>
                DescriptoPro does not utilize invasive third-party ad trackers or cross-site telemetry cookies.
              </p>
            </div>
          )}

          {/* TAB 4: DEVELOPER & CONTACT INFORMATION */}
          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className="bg-slate-900 text-white p-5 rounded-xl space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center text-slate-950 font-bold text-lg">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-base text-white">Official Developer Contact</h5>
                    <p className="text-xs text-amber-300 font-mono">For Support, Legal Inquiries & Custom Software Development</p>
                  </div>
                </div>

                <div className="bg-slate-800 p-3.5 rounded-lg border border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-slate-300">Developer Email:</span>
                  <a 
                    href="mailto:worksoheb@gmail.com" 
                    className="text-amber-400 hover:text-amber-300 font-bold text-sm underline flex items-center gap-1.5"
                  >
                    worksoheb@gmail.com <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="bg-slate-800/80 p-3.5 rounded-lg border border-slate-700/80 text-xs text-slate-300 space-y-1">
                  <p className="font-bold text-slate-200">Services Offered:</p>
                  <ul className="list-disc pl-4 text-slate-400 space-y-0.5">
                    <li>Custom CBT & Exam Terminal Software Development</li>
                    <li>EdTech Web Applications & AI Automated Grading Integrations</li>
                    <li>Institutional Customizations & Mock Test Portals</li>
                  </ul>
                </div>
              </div>

              <p className="text-xs text-slate-500 italic">
                For feedback, bug reports, or legal notices, please write directly to <strong className="text-slate-800">worksoheb@gmail.com</strong>.
              </p>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-100 border-t border-slate-200 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>DescriptoPro Educational Shield — Updated 2026</span>
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white font-bold px-5 py-2 rounded-lg transition-colors cursor-pointer text-xs"
          >
            I Understand & Agree
          </button>
        </div>

      </div>
    </div>
  );
}
