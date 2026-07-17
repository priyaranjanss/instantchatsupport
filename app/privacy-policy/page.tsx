"use client";

import { useSiteSettings } from "@/components/site-settings-provider";
import PublicHeader from "@/components/public-header";
import Footer from "@/components/footer";

export default function PrivacyPolicyPage() {
  const { settings: siteSettings } = useSiteSettings();

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />

      {/* Content */}
      <div className="container mx-auto px-4 py-8 sm:py-12 md:py-16 lg:py-20 max-w-4xl">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 sm:mb-4">Privacy Policy</h1>
          <p className="text-muted-foreground">
            Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

        <div className="prose prose-slate dark:prose-invert max-w-none">
          {siteSettings.homepageContent?.legal?.privacyPolicy ? (
            <div dangerouslySetInnerHTML={{ __html: siteSettings.homepageContent.legal.privacyPolicy }} />
          ) : (
            <>
              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">1. Introduction</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Welcome to {siteSettings.siteName || "ChatFlow"} ("we," "our," or "us"). We are committed to protecting your privacy and ensuring you have a positive experience on our website and in using our AI-powered customer support services (the "Service").
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website, use our SaaS platform, or interact with us. Please read this privacy policy carefully. By accessing or using our Service, you agree to the collection and use of information in accordance with this policy.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">2. Information We Collect</h2>

                <h3 className="text-xl font-semibold mb-3">2.1 Personal Information</h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  We collect information that you provide directly to us when you register for an account, subscribe to a plan, or contact support:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mb-6">
                  <li><strong>Account Information:</strong> Name, email address, password, and phone number.</li>
                  <li><strong>Billing Information:</strong> Credit card details and billing address (processed securely by our payment providers, Stripe/PayPal).</li>
                  <li><strong>Business Information:</strong> Company name, website URL, industry, and size.</li>
                </ul>

                <h3 className="text-xl font-semibold mb-3">2.2 Usage and AI Data</h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  As an AI service provider, we process data to provide our core functionality:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2 mb-6">
                  <li><strong>Chat Logs:</strong> We store the content of conversations between your chatbots and your end-users to provide the service and history.</li>
                  <li><strong>Knowledge Base:</strong> Any documents, text, or website content you upload for training your chatbot.</li>
                  <li><strong>AI Model Interactions:</strong> Data sent to AI providers (e.g., OpenAI, Google Gemini) to generate responses.</li>
                  <li><strong>Usage Metrics:</strong> Activity logs, feature usage, and performance metrics.</li>
                </ul>

                <h3 className="text-xl font-semibold mb-3">2.3 Automatically Collected Data</h3>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li><strong>Device Data:</strong> IP address, browser type, operating system, and device identifiers.</li>
                  <li><strong>Cookies:</strong> We use cookies to maintain your session, remember preferences, and analyze site traffic.</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">3. How We Use Your Information</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  We use the collected data for the following purposes:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li><strong>Service Provision:</strong> To provide, operate, and maintain our AI chatbot platform.</li>
                  <li><strong>AI Processing:</strong> To train and query the AI models to answer your customers' questions essentially.</li>
                  <li><strong>Billing:</strong> To process your subscription payments and send invoices.</li>
                  <li><strong>Communication:</strong> To send you technical notices, updates, security alerts, and support messages.</li>
                  <li><strong>Improvement:</strong> To analyze usage trends and improve the quality of our AI responses and user interface.</li>
                  <li><strong>Security:</strong> To detect, prevent, and address technical issues and fraudulent activities.</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">4. Data Sharing and Third Parties</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  We do not sell your personal data. We share information only with:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li><strong>AI Service Providers:</strong> We transmit chat context to providers like OpenAI and Google to generate AI responses. These providers are bound by strict data processing agreements.</li>
                  <li><strong>Service Providers:</strong> Hosting (Vercel/AWS), database (Supabase/Prisma), and analytics providers who assist our operations.</li>
                  <li><strong>Payment Processors:</strong> Stripe and PayPal for secure payment processing. We do not store full credit card numbers.</li>
                  <li><strong>Legal Compliance:</strong> If required by law, court order, or government regulation.</li>
                </ul>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">5. Data Retention</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We retain your personal information and chatbot data for as long as your account is active or as needed to provide you with the Service. If you delete your account, we will delete your data from our active databases within 30 days, subject to legal retention obligations (e.g., for tax or auditing purposes).
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">6. Security</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We implement industry-standard security measures, including encryption in transit (SSL/TLS) and at rest, to protect your data. However, no method of transmission over the Internet is 100% secure. You are responsible for keeping your account credentials confidential.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">7. Your Rights</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Depending on your jurisdiction (e.g., GDPR, CCPA), you may have the right to:
                </p>
                <ul className="list-disc pl-6 text-muted-foreground space-y-2">
                  <li>Access and receive a copy of your data.</li>
                  <li>Rectify inaccurate or incomplete data.</li>
                  <li>Request deletion of your personal data ("Right to be Forgotten").</li>
                  <li>Restrict or object to processing.</li>
                  <li>Export your data in a portable format.</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  To exercise these rights, please contact us at {siteSettings.contactEmail || "support@chatflow.ai"}.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">8. Children's Privacy</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Our Service is not directed to individuals under the age of 18. We do not knowingly collect personal information from children.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">9. Changes to This Policy</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We may update this Privacy Policy periodically. We will notify you of any material changes via email or a prominent notice on our dashboard. Your continued use of the Service constitutes acceptance of the updated policy.
                </p>
              </section>

              <section className="mb-8">
                <h2 className="text-2xl font-semibold mb-4">10. Contact Us</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  If you have questions about this Privacy Policy, please contact us:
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






