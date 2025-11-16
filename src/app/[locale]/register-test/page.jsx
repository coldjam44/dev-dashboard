import RegisterTestClient from "../../register-test/page";

export default function LocalRegisterTestPage() {
  // This is a small server component wrapper so the client test page is
  // reachable under the i18n-prefixed routes (e.g. /en/register-test).
  return <RegisterTestClient />;
}
