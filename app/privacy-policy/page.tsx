import { PageIntro, SiteFrame } from "@/components/site/blocks";
import { siteContact } from "@/lib/site-contact";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/privacy-policy",
  title: "Privacy Policy",
  description:
    "How Instant Chat Support collects, uses, and protects information when you use the product.",
});

export default async function PrivacyPolicyPage() {

  return (
    <SiteFrame>
      <PageIntro eyebrow="Legal" title="Privacy policy" description="How we collect, use and protect information when you use Instant Chat Support." />
      <div className="site-container grid gap-12 py-16 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-0.5">
              <li><a href="#1-introduction" className="block py-1 text-sm text-muted-foreground hover:text-foreground">1. Introduction</a></li>
              <li><a href="#2-information-we-collect" className="block py-1 text-sm text-muted-foreground hover:text-foreground">2. Information We Collect</a></li>
              <li><a href="#3-how-we-use-your-information" className="block py-1 text-sm text-muted-foreground hover:text-foreground">3. How We Use Your Information</a></li>
              <li><a href="#4-data-sharing-and-third-parties" className="block py-1 text-sm text-muted-foreground hover:text-foreground">4. Data Sharing and Third Parties</a></li>
              <li><a href="#5-data-retention" className="block py-1 text-sm text-muted-foreground hover:text-foreground">5. Data Retention</a></li>
              <li><a href="#6-security" className="block py-1 text-sm text-muted-foreground hover:text-foreground">6. Security</a></li>
              <li><a href="#7-your-rights" className="block py-1 text-sm text-muted-foreground hover:text-foreground">7. Your Rights</a></li>
              <li><a href="#8-children-s-privacy" className="block py-1 text-sm text-muted-foreground hover:text-foreground">8. Children's Privacy</a></li>
              <li><a href="#9-changes-to-this-policy" className="block py-1 text-sm text-muted-foreground hover:text-foreground">9. Changes to This Policy</a></li>
              <li><a href="#10-contact-us" className="block py-1 text-sm text-muted-foreground hover:text-foreground">10. Contact Us</a></li>
          </ul>
        </nav>
        <article className="legal-prose max-w-3xl">

              <section id="1-introduction" className="scroll-mt-24">
                <h2>1. Introduction</h2>
                <p>
                  Welcome to ICS ("we," "our," or "us"). We are committed to protecting your privacy and ensuring you have a positive experience on our website and in using our AI-powered customer support services (the "Service").
                </p>
                <p>
                  This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website, use our SaaS platform, or interact with us. Please read this privacy policy carefully. By accessing or using our Service, you agree to the collection and use of information in accordance with this policy.
                </p>
              </section>

              <section id="2-information-we-collect" className="scroll-mt-24">
                <h2>2. Information We Collect</h2>

                <h3>2.1 Personal Information</h3>
                <p>
                  We collect information that you provide directly to us when you register for an account, subscribe to a plan, or contact support:
                </p>
                <ul>
                  <li><strong>Account Information:</strong> Name, email address, password, and phone number.</li>
                  <li><strong>Billing Information:</strong> Credit card details and billing address (processed securely by our payment provider, Razorpay).</li>
                  <li><strong>Business Information:</strong> Company name, website URL, industry, and size.</li>
                </ul>

                <h3>2.2 Usage and AI Data</h3>
                <p>
                  As an AI service provider, we process data to provide our core functionality:
                </p>
                <ul>
                  <li><strong>Chat Logs:</strong> We store the content of conversations between your chatbots and your end-users to provide the service and history.</li>
                  <li><strong>Knowledge Base:</strong> Any documents, text, or website content you upload for training your chatbot.</li>
                  <li><strong>AI Model Interactions:</strong> Data sent to AI providers (e.g., OpenAI, Google Gemini) to generate responses.</li>
                  <li><strong>Usage Metrics:</strong> Activity logs, feature usage, and performance metrics.</li>
                </ul>

                <h3>2.3 Automatically Collected Data</h3>
                <ul>
                  <li><strong>Device Data:</strong> IP address, browser type, operating system, and device identifiers.</li>
                  <li><strong>Cookies:</strong> We use cookies to maintain your session, remember preferences, and analyze site traffic.</li>
                </ul>
              </section>

              <section id="3-how-we-use-your-information" className="scroll-mt-24">
                <h2>3. How We Use Your Information</h2>
                <p>
                  We use the collected data for the following purposes:
                </p>
                <ul>
                  <li><strong>Service Provision:</strong> To provide, operate, and maintain our AI chatbot platform.</li>
                  <li><strong>AI Processing:</strong> To train and query the AI models to answer your customers' questions essentially.</li>
                  <li><strong>Billing:</strong> To process your subscription payments and send invoices.</li>
                  <li><strong>Communication:</strong> To send you technical notices, updates, security alerts, and support messages.</li>
                  <li><strong>Improvement:</strong> To analyze usage trends and improve the quality of our AI responses and user interface.</li>
                  <li><strong>Security:</strong> To detect, prevent, and address technical issues and fraudulent activities.</li>
                </ul>
              </section>

              <section id="4-data-sharing-and-third-parties" className="scroll-mt-24">
                <h2>4. Data Sharing and Third Parties</h2>
                <p>
                  We do not sell your personal data. We share information only with:
                </p>
                <ul>
                  <li><strong>AI Service Providers:</strong> We transmit chat context to providers like OpenAI and Google to generate AI responses. These providers are bound by strict data processing agreements.</li>
                  <li><strong>Service Providers:</strong> Hosting (Vercel/AWS), database (MongoDB/Prisma), and analytics providers who assist our operations.</li>
                  <li><strong>Payment Processors:</strong> Razorpay for secure payment processing. We do not store full credit card numbers.</li>
                  <li><strong>Legal Compliance:</strong> If required by law, court order, or government regulation.</li>
                </ul>
              </section>

              <section id="5-data-retention" className="scroll-mt-24">
                <h2>5. Data Retention</h2>
                <p>
                  We retain your personal information and chatbot data for as long as your account is active or as needed to provide you with the Service. If you delete your account, we will delete your data from our active databases within 30 days, subject to legal retention obligations (e.g., for tax or auditing purposes).
                </p>
              </section>

              <section id="6-security" className="scroll-mt-24">
                <h2>6. Security</h2>
                <p>
                  We implement industry-standard security measures, including encryption in transit (SSL/TLS) and at rest, to protect your data. However, no method of transmission over the Internet is 100% secure. You are responsible for keeping your account credentials confidential.
                </p>
              </section>

              <section id="7-your-rights" className="scroll-mt-24">
                <h2>7. Your Rights</h2>
                <p>
                  Depending on your jurisdiction (e.g., GDPR, CCPA), you may have the right to:
                </p>
                <ul>
                  <li>Access and receive a copy of your data.</li>
                  <li>Rectify inaccurate or incomplete data.</li>
                  <li>Request deletion of your personal data ("Right to be Forgotten").</li>
                  <li>Restrict or object to processing.</li>
                  <li>Export your data in a portable format.</li>
                </ul>
                <p>
                  To exercise these rights, please contact us{" "}
                  {siteContact.email ? (
                    <>
                      at <a href={`mailto:${siteContact.email}`}>{siteContact.email}</a>
                    </>
                  ) : (
                    <>
                      through our <a href="/contact">contact page</a>
                    </>
                  )}
                  .
                </p>
              </section>

              <section id="8-children-s-privacy" className="scroll-mt-24">
                <h2>8. Children's Privacy</h2>
                <p>
                  Our Service is not directed to individuals under the age of 18. We do not knowingly collect personal information from children.
                </p>
              </section>

              <section id="9-changes-to-this-policy" className="scroll-mt-24">
                <h2>9. Changes to This Policy</h2>
                <p>
                  We may update this Privacy Policy periodically. We will notify you of any material changes via email or a prominent notice on our dashboard. Your continued use of the Service constitutes acceptance of the updated policy.
                </p>
              </section>

              <section id="10-contact-us" className="scroll-mt-24">
                <h2>10. Contact Us</h2>
                <p>
                  If you have questions about this Privacy Policy, please contact us:
                </p>
                <div>
                  {siteContact.email && (
                    <p>
                      <strong>Email:</strong> <a href={`mailto:${siteContact.email}`}>{siteContact.email}</a>
                    </p>
                  )}
                  {siteContact.phone && (
                    <p>
                      <strong>Phone:</strong> <a href={`tel:${siteContact.phone}`}>{siteContact.phone}</a>
                    </p>
                  )}
                  {siteContact.address && (
                    <p>
                      <strong>Address:</strong> <span>{siteContact.address}</span>
                    </p>
                  )}
                </div>
              </section>
            
        </article>
      </div>
    </SiteFrame>
  );
}
