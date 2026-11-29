// pages/vendor-signup.js
// The old separate vendor sign-up form is retired. Anyone who lands here (an old bookmark or link) is sent to the
// main sign-up page, which has the Terms agreement and the full email-confirmation flow.
import { useEffect } from "react";
import { useRouter } from "next/router";

export default function VendorSignUpRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/?mode=signup&plan=vendor");
  }, [router]);

  return (
    <div style={{ padding: 40, textAlign: "center", fontFamily: "sans-serif", color: "#666" }}>
      Taking you to sign up...
    </div>
  );
}
