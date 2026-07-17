"use client";

import { useSiteSettings } from "@/components/site-settings-provider";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";

export default function TermsOfServicePage() {
  const { settings: siteSettings } = useSiteSettings();

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      {/* Content */}
      <div className="container mx-auto px-4 py-8 sm:py-12 md:py-16 lg:py-20 max-w-4xl">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 sm:mb-4">Terms of Service</h1>
          <p className="text-muted-foreground">
            Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        <div className="prose prose-slate dark:prose-invert max-w-none">
          {siteSettings.homepageContent?.legal?.termsOfService ? (
            <div dangerouslySetInnerHTML={{ __html: siteSettings.homepageContent.legal.termsOfService }} />
          ) : (
            <>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  By accessing or using {siteSettings.siteName || "ChatFlow"} ("the Service"), you agree to be bound by these Terms of Service ("Terms"). These Terms constitute a legally binding agreement between you and {siteSettings.siteName || "ChatFlow"}. If you do not agree to these Terms, you may not access or use the Service.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">2. Description of Service</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  {siteSettings.siteName || "ChatFlow"} provides an AI-powered customer support chatbot platform that allows businesses to automate customer interactions. We reserve the right to modify, suspend, or discontinue the Service at any time, with or without notice.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">3. User Accounts</h2>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li><strong>Registration:</strong> You must provide accurate and complete information when creating an account.</li>
                  <li><strong>Security:</strong> You are responsible for maintaining the confidentiality of your password and account. You are fully responsible for all activities that occur under your account.</li>
                  <li><strong>Age Requirement:</strong> You must be at least 18 years old to use the Service.</li>
                  <li><strong>Notification:</strong> You must notify us immediately of any unauthorized use of your account.</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">4. Subscription and Payments</h2>
                <h3 className="text-xl font-semibold mb-3">4.1 Fees</h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Some parts of the Service are billed on a subscription basis ("Subscription(s)"). You will be billed in advance on a recurring and periodic basis (such as monthly or annually).
                </p>
                <h3 className="text-xl font-semibold mb-3">4.2 Free Trial</h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  We may offer a free trial period. You will not be charged until the trial period expires. If you do not cancel before the trial ends, you will be automatically charged the applicable subscription fee.
                </p>
                <h3 className="text-xl font-semibold mb-3">4.3 Cancellation</h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  You may cancel your subscription at any time. Your cancellation will take effect at the end of the current billing period. There are no refunds for partial months or unused services.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">5. Acceptable Use Policy</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  You agree NOT to use the Service to:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li>Upload or transmit content that is illegal, harmful, threatening, abusive, or defamatory.</li>
                  <li>Violate any applicable laws or regulations.</li>
                  <li>Infringe upon the intellectual property rights of others.</li>
                  <li>Attempt to reverse engineer, decompile, or hack the Service.</li>
                  <li>Send unsolicited advertising or spam.</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">6. Intellectual Property</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The Service and its original content (excluding content provided by users), features, and functionality are and will remain the exclusive property of {siteSettings.siteName || "ChatFlow"}.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Your Content: You retain ownership of any data, text, or files you upload to the Service ("User Content"). By uploading content, you grant us a license to use it strictly for providing and improving the Service.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">7. Limitation of Liability</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  To the maximum extent permitted by law, {siteSettings.siteName || "ChatFlow"} shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, or goodwill, arising out of your use or inability to use the Service.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">8. Disclaimer</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The Service is provided on an "AS IS" and "AS AVAILABLE" basis. We make no warranties, expressed or implied, regarding the reliability, accuracy, or availability of the Service.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">9. Termination</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">10. Governing Law</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  These Terms shall be governed by and construed in accordance with the laws of the jurisdiction where {siteSettings.siteName || "ChatFlow"} is established, without regard to its conflict of law provisions.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">11. Contact Information</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  If you have any questions about these Terms, please contact us:
                </p>
                <div className="bg-muted/50 p-6 rounded-lg border">
                  {siteSettings.contactEmail && (
                    <p className="text-muted-foreground mb-2">
                      <strong>Email:</strong> <a href={`mailto:${siteSettings.contactEmail}`} className="text-primary hover:underline">{siteSettings.contactEmail}</a>
                    </p>
                  )}
                  {siteSettings.contactPhone && (
                    <p className="text-muted-foreground mb-2">
                      <strong>Phone:</strong> <a href={`tel:${siteSettings.contactPhone}`} className="text-primary hover:underline">{siteSettings.contactPhone}</a>
                    </p>
                  )}
                  {siteSettings.contactAddress && (
                    <p className="text-muted-foreground">
                      <strong>Address:</strong> <span className="whitespace-pre-line">{siteSettings.contactAddress}</span>
                    </p>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}






