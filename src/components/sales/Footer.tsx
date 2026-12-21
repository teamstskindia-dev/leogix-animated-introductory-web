import { LOGO } from "@/lib/content";
import { LEOGIX_HOME, ASK_URL, LOGIN_URL, SALES_CONTACT_URL } from "@/lib/sales/site";

/** Footer with the giant Leogix Sales wordmark. */
export default function Footer() {
  return (
    <footer className="ftr">
      <div className="ftw">
        <div><a className="brand" href="#top"><img src={LOGO.sales} alt="" />Leogix <span>Sales</span></a>
          <p className="tl">Real Intelligence that runs your sales, from first lead to final sale.</p>
          <a className="eco2" href={LEOGIX_HOME}><img src={LOGO.mark} alt="" />Part of the Leogix ecosystem</a></div>
        <div><h4>Product</h4><ul><li><a href="#how">How it works</a></li><li><a href="#whatsapp">WhatsApp</a></li><li><a href="#modes">RI Mode &amp; Manual</a></li><li><a href="#features">Features</a></li><li><a href="#industries">Industries</a></li><li><a href="#talk">Talk to Leo</a></li><li><a href="#pricing">Pricing</a></li></ul></div>
        <div><h4>Leogix</h4><ul><li><a href={LEOGIX_HOME}>Leogix</a></li><li><a href={ASK_URL}>Leogix Ask</a></li><li><a href="#" aria-disabled="true">Leogix Support</a><span className="soon">Soon</span></li></ul></div>
        <div><h4>Get started</h4><ul><li><a href={SALES_CONTACT_URL}>Book a demo</a></li><li><a href={LOGIN_URL} target="_blank" rel="noopener noreferrer">Log in</a></li><li><a href="#faq">FAQ</a></li></ul></div>
      </div>
      <div className="fbot"><span>© 2026 Leogix. All rights reserved.</span><span><a href="#">Privacy</a><a href="#">Terms</a></span></div>
      <div className="fword" aria-hidden="true">Leogix <span>Sales</span></div>
    </footer>
  );
}
