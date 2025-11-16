import { redirect } from "next/navigation";

export default async function Home({ params }) {
  // Redirect to the locale-aware dashboard route. Use the incoming locale
  // param to build the correct path (e.g. /en/dashboard).
  const resolvedParams = await params;
  const locale = resolvedParams?.locale || 'en';
  redirect(`/${locale}/dashboard`);
}
