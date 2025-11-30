import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/privacy")({
  component: Privacy,
});

function Privacy() {
  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-12">
      {/* Header */}
      <div className="bg-white px-6 pt-12 pb-8 rounded-b-[40px] shadow-sm relative">
        <Link
          to="/"
          className="absolute top-8 left-6 p-2 bg-slate-100 rounded-full text-slate-600 hover:bg-slate-200 transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-3xl font-bold text-slate-900 text-center">Privacy Policy</h1>
      </div>

      {/* Content */}
      <div className="p-8 max-w-3xl mx-auto">
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-8 space-y-6">
          <p className="text-slate-600 leading-relaxed">
            Your privacy is important to us. This Privacy Policy explains how Receipt Vault collects, uses, and protects your personal information when you use our receipt scanning and purchase tracking service.
          </p>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">Information We Collect</h2>
            <p className="text-slate-600 leading-relaxed">
              We collect information you provide directly to us, including receipt images, purchase data, and account information. We also collect information about how you use our services, including scanning activity and feature usage.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">How We Use Your Information</h2>
            <p className="text-slate-600 leading-relaxed">
              We use the information we collect to provide, maintain, and improve our services, including analyzing receipt images, tracking warranties and return windows, and sending you relevant alerts. We may also use your information to communicate with you about updates and promotional offers.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">Data Security</h2>
            <p className="text-slate-600 leading-relaxed">
              We implement appropriate security measures to protect your personal information from unauthorized access, alteration, disclosure, or destruction. Your receipt images and purchase data are stored securely and encrypted in transit and at rest.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">Information Sharing</h2>
            <p className="text-slate-600 leading-relaxed">
              We do not sell your personal information to third parties. We may share your information with service providers who assist us in operating our services, subject to confidentiality agreements.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">Your Rights</h2>
            <p className="text-slate-600 leading-relaxed">
              You have the right to access, update, or delete your personal information at any time. You can also opt out of promotional communications while continuing to receive service-related notifications.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">Changes to This Policy</h2>
            <p className="text-slate-600 leading-relaxed">
              We may update this Privacy Policy from time to time. We will notify you of any significant changes by posting the new policy on this page and updating the "Last Updated" date below.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <p className="text-slate-400 text-sm">
              Last Updated: November 29, 2025
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
