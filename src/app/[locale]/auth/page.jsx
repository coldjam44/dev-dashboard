import { redirect } from "next/navigation";

function Auth() {
  redirect("/auth/login");
}

export default Auth;
