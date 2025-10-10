import { useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Download, Shield } from "lucide-react";

export default function PrivacyPolicy() {
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  const handleDownloadPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const policyContent = document.getElementById('privacy-policy-content')?.innerHTML || '';
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Electronic FX Pty Ltd - Privacy Policy</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 800px;
              margin: 0 auto;
              padding: 20px;
            }
            h1 {
              color: #1a1a1a;
              border-bottom: 3px solid #2563eb;
              padding-bottom: 10px;
              margin-bottom: 20px;
            }
            h2 {
              color: #1a1a1a;
              margin-top: 30px;
              margin-bottom: 15px;
            }
            h3 {
              color: #374151;
              margin-top: 20px;
              margin-bottom: 10px;
            }
            p, li {
              margin-bottom: 10px;
            }
            ul {
              margin-left: 20px;
            }
            .header-info {
              background: #f3f4f6;
              padding: 15px;
              border-radius: 8px;
              margin-bottom: 30px;
            }
          </style>
        </head>
        <body>
          ${policyContent}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <Shield className="text-primary" size={32} />
              <h1 className="text-3xl font-bold">Privacy Policy</h1>
            </div>
            <Button onClick={handleDownloadPDF} variant="outline">
              <Download className="mr-2" size={16} />
              Download PDF
            </Button>
          </div>
          <p className="text-muted-foreground">
            Last Updated: January 1, {currentYear}
          </p>
        </div>

        <Card>
          <CardContent className="p-8" id="privacy-policy-content">
            <div className="header-info">
              <h2 className="text-xl font-semibold mb-2">Electronic FX Pty Ltd</h2>
              <p className="text-sm">ABN: 34 079 142 162</p>
              <p className="text-sm">Unit 13, 17 Indy Court, Carrara QLD 4211</p>
              <p className="text-sm">Phone: (07) 5527 2888</p>
              <p className="text-sm">Email: admin@efx.net.au</p>
            </div>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">1. Introduction</h2>
              <p>
                Electronic FX Pty Ltd ("we", "us", "our") is committed to protecting your privacy and complying with the Privacy Act 1988 (Cth) and the Australian Privacy Principles (APPs). This Privacy Policy explains how we collect, use, disclose, and protect your personal information.
              </p>
              <p>
                By using our website, services, or providing us with your personal information, you consent to the collection, use, and disclosure of your information in accordance with this Privacy Policy.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">2. Information We Collect</h2>
              
              <h3 className="text-lg font-semibold mb-3">2.1 Personal Information</h3>
              <p>We may collect the following types of personal information:</p>
              <ul className="list-disc ml-6 mb-4">
                <li>Contact details (name, email address, phone number, business address)</li>
                <li>Business information (company name, ABN/ACN, business type)</li>
                <li>Account credentials (username, encrypted password)</li>
                <li>Payment information (credit card details, billing address)</li>
                <li>Order and transaction history</li>
                <li>Delivery and shipping information</li>
                <li>Communication preferences</li>
                <li>Technical support inquiries and correspondence</li>
              </ul>

              <h3 className="text-lg font-semibold mb-3">2.2 Automatically Collected Information</h3>
              <p>When you visit our website, we may automatically collect:</p>
              <ul className="list-disc ml-6 mb-4">
                <li>IP address and device information</li>
                <li>Browser type and version</li>
                <li>Operating system</li>
                <li>Pages visited and time spent on pages</li>
                <li>Referring website addresses</li>
                <li>Cookies and similar tracking technologies</li>
              </ul>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">3. How We Use Your Information</h2>
              <p>We collect and use your personal information for the following purposes:</p>
              <ul className="list-disc ml-6 mb-4">
                <li>Processing and fulfilling your orders</li>
                <li>Providing customer support and technical assistance</li>
                <li>Communicating with you about products, services, and promotions</li>
                <li>Processing payments and preventing fraud</li>
                <li>Improving our website, products, and services</li>
                <li>Complying with legal and regulatory requirements</li>
                <li>Sending newsletters and marketing communications (with your consent)</li>
                <li>Analyzing usage patterns and website performance</li>
                <li>Managing your account and preferences</li>
              </ul>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">4. Disclosure of Your Information</h2>
              <p>We may disclose your personal information to:</p>
              <ul className="list-disc ml-6 mb-4">
                <li><strong>Service Providers:</strong> Third-party vendors who assist us in operating our business (e.g., payment processors, shipping companies, cloud hosting providers)</li>
                <li><strong>Business Partners:</strong> Manufacturers and suppliers for warranty and product support purposes</li>
                <li><strong>Legal Authorities:</strong> When required by law, court order, or to protect our legal rights</li>
                <li><strong>Professional Advisors:</strong> Lawyers, accountants, and auditors as necessary</li>
                <li><strong>Business Transfers:</strong> In the event of a merger, acquisition, or sale of assets</li>
              </ul>
              <p>
                We do not sell, rent, or trade your personal information to third parties for marketing purposes without your explicit consent.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">5. International Data Transfers</h2>
              <p>
                Your personal information may be stored on servers located outside Australia, including but not limited to the United States. We ensure that any overseas recipients comply with privacy standards equivalent to the Australian Privacy Principles.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">6. Security of Your Information</h2>
              <p>
                We take reasonable steps to protect your personal information from misuse, interference, loss, unauthorized access, modification, or disclosure. Our security measures include:
              </p>
              <ul className="list-disc ml-6 mb-4">
                <li>Encryption of sensitive data during transmission (SSL/TLS)</li>
                <li>Secure storage systems and access controls</li>
                <li>Regular security assessments and updates</li>
                <li>Employee training on privacy and security practices</li>
                <li>Secure payment processing through certified providers</li>
              </ul>
              <p>
                However, no method of transmission over the internet or electronic storage is completely secure. While we strive to protect your information, we cannot guarantee absolute security.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">7. Your Rights and Choices</h2>
              <p>Under the Australian Privacy Principles, you have the right to:</p>
              <ul className="list-disc ml-6 mb-4">
                <li><strong>Access:</strong> Request access to the personal information we hold about you</li>
                <li><strong>Correction:</strong> Request correction of inaccurate or incomplete information</li>
                <li><strong>Deletion:</strong> Request deletion of your personal information (subject to legal obligations)</li>
                <li><strong>Opt-out:</strong> Unsubscribe from marketing communications at any time</li>
                <li><strong>Complaint:</strong> Lodge a complaint about our handling of your personal information</li>
              </ul>
              <p>
                To exercise any of these rights, please contact us using the details provided in Section 12.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">8. Cookies and Tracking Technologies</h2>
              <p>
                Our website uses cookies and similar technologies to enhance your browsing experience. Cookies are small text files stored on your device that help us:
              </p>
              <ul className="list-disc ml-6 mb-4">
                <li>Remember your preferences and settings</li>
                <li>Analyze website traffic and usage patterns</li>
                <li>Provide personalized content and recommendations</li>
                <li>Maintain your shopping cart</li>
                <li>Enable secure login functionality</li>
              </ul>
              <p>
                You can control cookie preferences through your browser settings. However, disabling cookies may limit some website functionality.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">9. Data Retention</h2>
              <p>
                We retain your personal information for as long as necessary to fulfill the purposes outlined in this Privacy Policy, unless a longer retention period is required or permitted by law. When information is no longer needed, we will securely delete or anonymize it.
              </p>
              <p>
                Transaction records and financial information are retained for a minimum of seven years in compliance with Australian taxation laws.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">10. Third-Party Links</h2>
              <p>
                Our website may contain links to third-party websites. We are not responsible for the privacy practices or content of these external sites. We encourage you to review the privacy policies of any third-party websites you visit.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">11. Changes to This Privacy Policy</h2>
              <p>
                We may update this Privacy Policy from time to time to reflect changes in our practices or legal requirements. The updated policy will be posted on our website with a revised "Last Updated" date. We encourage you to review this Privacy Policy periodically.
              </p>
              <p>
                Material changes will be notified to you via email or a prominent notice on our website.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">12. Contact Us</h2>
              <p>
                If you have any questions, concerns, or complaints about this Privacy Policy or our privacy practices, please contact us:
              </p>
              <div className="bg-muted p-4 rounded-lg mt-4">
                <p className="font-semibold">Privacy Officer</p>
                <p>Electronic FX Pty Ltd</p>
                <p>Unit 13, 17 Indy Court</p>
                <p>Carrara, QLD 4211</p>
                <p className="mt-2">Phone: (07) 5527 2888</p>
                <p>Email: admin@efx.net.au</p>
              </div>
              <p className="mt-4">
                If you are not satisfied with our response, you may also lodge a complaint with the Office of the Australian Information Commissioner (OAIC):
              </p>
              <div className="bg-muted p-4 rounded-lg mt-4">
                <p className="font-semibold">Office of the Australian Information Commissioner</p>
                <p>Website: www.oaic.gov.au</p>
                <p>Phone: 1300 363 992</p>
                <p>Email: enquiries@oaic.gov.au</p>
              </div>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">13. Consent</h2>
              <p>
                By using our website and services, you acknowledge that you have read, understood, and agree to the terms of this Privacy Policy. If you do not agree with this Privacy Policy, please do not use our website or provide us with your personal information.
              </p>
            </section>

            <div className="mt-8 p-4 bg-primary/10 rounded-lg">
              <p className="text-sm text-center">
                © {currentYear} Electronic FX Pty Ltd. All rights reserved.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Footer />
    </div>
  );
}
