import Header from "@/components/header/Header";
import BlogsSection from "@/components/blogs/Blogs";

async function Blogs() {
  const blogsResponse = await fetch(
    process.env.NEXT_PUBLIC_BASE_URL + "/blogs",
    {
      cache: "no-store",
    }
  );
  const blogsData = await blogsResponse.json();
  const blogs = blogsData.blogs;

  return (
    <div className="page">
      <Header />
      <BlogsSection blogs={blogs} />
    </div>
  );
}

export default Blogs;
