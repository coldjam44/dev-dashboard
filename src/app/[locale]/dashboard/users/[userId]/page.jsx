import UserDetailsSection from "@/components/users/user-details/UserDetails";

async function UserDetails({ params }) {
  const { userId } = await params;

  return <UserDetailsSection userId={userId} />;
}

export default UserDetails;
