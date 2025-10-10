import { useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Download, FileText } from "lucide-react";

export default function TermsOfUse() {
  const currentYear = useMemo(() => new Date().getFullYear(), []);

  const handleDownloadPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const termsContent = document.getElementById('terms-of-use-content')?.innerHTML || '';
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Electronic FX Pty Ltd - Terms of Use</title>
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
          ${termsContent}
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
              <FileText className="text-primary" size={32} />
              <h1 className="text-3xl font-bold">Terms of Use</h1>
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
          <CardContent className="p-8" id="terms-of-use-content">
            <div className="header-info">
              <h2 className="text-xl font-semibold mb-2">Electronic FX Pty Ltd</h2>
              <p className="text-sm">ABN: 34 079 142 162</p>
              <p className="text-sm">Unit 13, 17 Indy Court, Carrara QLD 4211</p>
              <p className="text-sm">Phone: (07) 5527 2888</p>
              <p className="text-sm">Email: admin@efx.net.au</p>
            </div>

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">1. Agreement to Terms</h2>
              <p>
                These Terms of Use constitute a legally binding agreement made between you, whether personally or on behalf of an entity ("you") and Electronic FX Pty Ltd ABN 34 079 142 162 ("we", "us", or "our"), concerning your access to and use of the Electronic FX website and services.
              </p>
              <p>
                By accessing or using our website and services, you agree that you have read, understood, and agree to be bound by all of these Terms of Use. If you do not agree with all of these terms, then you are expressly prohibited from using the site and you must discontinue use immediately.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">2. Australian Consumer Law</h2>
              <p>
                Our goods and services come with guarantees that cannot be excluded under the Australian Consumer Law. For major failures with the service, you are entitled to:
              </p>
              <ul className="list-disc ml-6 mb-4">
                <li>Cancel your service contract with us; and</li>
                <li>A refund for the unused portion, or to compensation for its reduced value.</li>
              </ul>
              <p>
                You are also entitled to be compensated for any other reasonably foreseeable loss or damage. If the failure does not amount to a major failure, you are entitled to have problems with the service rectified in a reasonable time and, if this is not done, to cancel your contract and obtain a refund for the unused portion of the contract.
              </p>
              <p>
                Nothing in these Terms of Use is intended to limit or exclude any rights you may have under the Competition and Consumer Act 2010 (Cth) or other applicable Australian consumer protection laws.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">3. Intellectual Property Rights</h2>
              <p>
                Unless otherwise indicated, the site and all content, features, and functionality (including but not limited to all information, software, text, displays, images, video, and audio, and the design, selection, and arrangement thereof) are owned by Electronic FX Pty Ltd and are protected by Australian and international copyright, trademark, patent, trade secret, and other intellectual property or proprietary rights laws.
              </p>
              <p>
                You are permitted to use the site for your personal, non-commercial use only. You may not copy, reproduce, aggregate, republish, upload, post, publicly display, encode, translate, transmit, distribute, sell, license, or otherwise exploit for any commercial purposes whatsoever, any portion of or access to the site without our express prior written permission.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">4. User Registration and Account</h2>
              <p>
                To access certain features of our services, you may be required to register for an account. When you register for an account, you agree to:
              </p>
              <ul className="list-disc ml-6 mb-4">
                <li>Provide accurate, current, and complete information</li>
                <li>Maintain and promptly update your account information</li>
                <li>Maintain the security and confidentiality of your login credentials</li>
                <li>Accept all risks of unauthorized access to your account and the information you provide</li>
                <li>Immediately notify us of any unauthorized use of your account</li>
              </ul>
              <p>
                You are responsible for all activities that occur under your account, whether or not you authorized such activities. We reserve the right to suspend or terminate your account if any information provided proves to be inaccurate, false, or misleading.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">5. Product Information and Pricing</h2>
              
              <h3 className="text-lg font-semibold mb-3">5.1 Product Descriptions</h3>
              <p>
                We make every effort to display our products and their specifications as accurately as possible. However, we do not warrant that product descriptions, images, or other content is accurate, complete, reliable, current, or error-free.
              </p>

              <h3 className="text-lg font-semibold mb-3">5.2 Pricing</h3>
              <p>
                All prices are displayed in Australian Dollars (AUD) and include GST unless otherwise stated. We reserve the right to change prices at any time without notice. The price applicable to your order will be the price displayed at the time you place your order.
              </p>

              <h3 className="text-lg font-semibold mb-3">5.3 Pricing Errors</h3>
              <p>
                Despite our best efforts, a small number of items may be mispriced. If we discover a pricing error, we will notify you as soon as possible and give you the option to reconfirm your order at the correct price or cancel it.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">6. Orders and Payment</h2>
              
              <h3 className="text-lg font-semibold mb-3">6.1 Order Acceptance</h3>
              <p>
                Your order constitutes an offer to purchase products from us. We reserve the right to accept or decline your order for any reason, including but not limited to product availability, errors in product or pricing information, or problems identified by our credit or fraud prevention department.
              </p>

              <h3 className="text-lg font-semibold mb-3">6.2 Payment Terms</h3>
              <p>
                Payment must be made at the time of ordering unless credit terms have been specifically arranged. We accept payment via credit card, debit card, and other methods as displayed at checkout. All payments are processed securely through our payment provider, Square.
              </p>

              <h3 className="text-lg font-semibold mb-3">6.3 Trade Accounts</h3>
              <p>
                Trade accounts with credit terms are available to approved customers. Credit terms are subject to our credit policy and may be withdrawn at any time. Trade account holders must comply with the agreed payment terms.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">7. Delivery and Risk</h2>
              
              <h3 className="text-lg font-semibold mb-3">7.1 Delivery</h3>
              <p>
                We will make reasonable efforts to deliver products within the estimated timeframes provided. However, delivery times are estimates only and we are not liable for any delays. Risk in the goods passes to you upon delivery.
              </p>

              <h3 className="text-lg font-semibold mb-3">7.2 Inspection of Goods</h3>
              <p>
                You must inspect all goods immediately upon delivery. Any claims for shortages, damage, or defects must be notified to us within 7 days of delivery. Failure to inspect and notify us may affect your rights under the Australian Consumer Law.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">8. Returns and Refunds</h2>
              <p>
                Our returns and refunds policy is designed to comply with the Australian Consumer Law. You may be entitled to a return, refund, repair, or replacement if:
              </p>
              <ul className="list-disc ml-6 mb-4">
                <li>The goods have a major fault that would have stopped you from buying them if you had known about it</li>
                <li>The goods are significantly different from the description or sample shown to you</li>
                <li>The goods are substantially unfit for their common purpose and cannot easily be fixed within a reasonable time</li>
              </ul>
              <p>
                For non-faulty goods, returns may be accepted at our discretion and may be subject to restocking fees. Electrical products must be returned unopened and in original packaging. Custom or special-order items are generally not eligible for return unless faulty.
              </p>
              <p>
                Change of mind returns must be requested within 14 days of purchase and are subject to our approval. All returns must be in original, resaleable condition.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">9. Warranties</h2>
              
              <h3 className="text-lg font-semibold mb-3">9.1 Manufacturer Warranties</h3>
              <p>
                Many of our products come with manufacturer warranties. The terms and duration of these warranties vary by product and manufacturer. We will provide warranty information where available.
              </p>

              <h3 className="text-lg font-semibold mb-3">9.2 Installation</h3>
              <p>
                All electrical products must be installed by a licensed electrician in accordance with Australian Standards and relevant electrical safety regulations. Failure to do so may void the manufacturer's warranty and create serious safety hazards.
              </p>

              <h3 className="text-lg font-semibold mb-3">9.3 Limitation of Warranties</h3>
              <p>
                To the fullest extent permitted by law, we disclaim all warranties and representations, whether express or implied, including but not limited to implied warranties of merchantability and fitness for a particular purpose, except as required by the Australian Consumer Law.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">10. Limitation of Liability</h2>
              <p>
                To the maximum extent permitted by law, in no event will we or our directors, employees, or agents be liable to you or any third party for any indirect, consequential, exemplary, incidental, special, or punitive damages, including lost profit, lost revenue, loss of data, or other damages arising from your use of the site or services.
              </p>
              <p>
                Our liability to you for any cause whatsoever and regardless of the form of the action will at all times be limited to the amount paid, if any, by you to us for the specific product or service giving rise to the claim.
              </p>
              <p>
                Nothing in these Terms of Use is intended to limit or exclude our liability for:
              </p>
              <ul className="list-disc ml-6 mb-4">
                <li>Death or personal injury caused by our negligence</li>
                <li>Fraud or fraudulent misrepresentation</li>
                <li>Any liability that cannot be excluded or limited under Australian law</li>
              </ul>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">11. Prohibited Uses</h2>
              <p>
                You may use the site only for lawful purposes and in accordance with these Terms. You agree not to use the site:
              </p>
              <ul className="list-disc ml-6 mb-4">
                <li>In any way that violates any applicable national, state, or local law or regulation</li>
                <li>To transmit any advertising or promotional material without our prior written consent</li>
                <li>To impersonate or attempt to impersonate us, our employees, another user, or any other person or entity</li>
                <li>To engage in any conduct that restricts or inhibits anyone's use or enjoyment of the site</li>
                <li>To use any automated system, including robots, spiders, or scrapers, to access the site</li>
                <li>To introduce any viruses, trojan horses, worms, or other material that is malicious or technologically harmful</li>
              </ul>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">12. Privacy and Data Protection</h2>
              <p>
                Your privacy is important to us. Our collection, use, and disclosure of personal information is governed by our Privacy Policy, which complies with the Privacy Act 1988 (Cth) and the Australian Privacy Principles.
              </p>
              <p>
                By using our services, you consent to our collection and use of your personal information as described in our Privacy Policy. Please review our Privacy Policy to understand our practices.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">13. Governing Law and Jurisdiction</h2>
              <p>
                These Terms of Use and any dispute or claim arising out of or in connection with them or their subject matter shall be governed by and construed in accordance with the laws of Queensland, Australia.
              </p>
              <p>
                You irrevocably submit to the exclusive jurisdiction of the courts of Queensland, Australia, to settle any dispute or claim that arises out of or in connection with these Terms of Use.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">14. Dispute Resolution</h2>
              <p>
                If a dispute arises between you and Electronic FX Pty Ltd, we encourage you to contact us first to seek a resolution. We are committed to working with you to reach a fair and equitable solution.
              </p>
              <p>
                If we cannot resolve the dispute directly, you may wish to contact a dispute resolution service such as:
              </p>
              <ul className="list-disc ml-6 mb-4">
                <li>Queensland Civil and Administrative Tribunal (QCAT) - for claims up to $25,000</li>
                <li>Australian Small Business and Family Enterprise Ombudsman</li>
                <li>Your relevant industry ombudsman or consumer affairs body</li>
              </ul>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">15. Termination</h2>
              <p>
                We may terminate or suspend your account and access to the site immediately, without prior notice or liability, for any reason, including without limitation if you breach these Terms of Use.
              </p>
              <p>
                Upon termination, your right to use the site will immediately cease. All provisions of these Terms which by their nature should survive termination shall survive, including ownership provisions, warranty disclaimers, indemnity, and limitations of liability.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">16. Changes to Terms</h2>
              <p>
                We reserve the right to modify or replace these Terms of Use at any time at our sole discretion. If a revision is material, we will provide at least 30 days' notice prior to any new terms taking effect.
              </p>
              <p>
                By continuing to access or use our site and services after those revisions become effective, you agree to be bound by the revised terms. If you do not agree to the new terms, please stop using the site and services.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">17. Severability</h2>
              <p>
                If any provision of these Terms of Use is held to be unenforceable or invalid, such provision will be changed and interpreted to accomplish the objectives of such provision to the greatest extent possible under applicable law, and the remaining provisions will continue in full force and effect.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">18. Entire Agreement</h2>
              <p>
                These Terms of Use, together with our Privacy Policy and any other legal notices published by us on the site, constitute the entire agreement between you and Electronic FX Pty Ltd concerning your use of the site and services.
              </p>
            </section>

            <Separator className="my-6" />

            <section className="mb-8">
              <h2 className="text-2xl font-semibold mb-4">19. Contact Information</h2>
              <p>
                If you have any questions about these Terms of Use, please contact us:
              </p>
              <div className="mt-4 p-4 bg-muted rounded-lg">
                <p className="font-semibold">Electronic FX Pty Ltd</p>
                <p>ABN: 34 079 142 162</p>
                <p>Unit 13, 17 Indy Court, Carrara QLD 4211</p>
                <p>Phone: (07) 5527 2888</p>
                <p>Email: admin@efx.net.au</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Business Hours: Monday to Friday, 7:00 AM - 4:00 PM AEST
                </p>
              </div>
            </section>

            <Separator className="my-6" />

            <section>
              <p className="text-sm text-muted-foreground italic">
                These Terms of Use were last updated on January 1, {currentYear}. Electronic FX Pty Ltd is committed to complying with all applicable Australian laws and regulations, including the Australian Consumer Law, Privacy Act 1988 (Cth), and Competition and Consumer Act 2010 (Cth).
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
      
      <Footer />
    </div>
  );
}
