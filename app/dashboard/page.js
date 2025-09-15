"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { LayoutDashboard, Users, FileText, CircleUserRound, LogOut, PlusCircle, Smile, Grid2x2Plus, } from "lucide-react";
import dynamic from "next/dynamic";

const RichTextEditor = dynamic(
  () => import("../../components/RichTextEditor"),
  { ssr: false }
);

const stripHtml = (html) => {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
};

export default function DashboardPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  const [currentPage, setCurrentPage] = useState("dashboard");
  
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);  

  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [excerpt, setExcerpt] = useState("");
  const [seoKeywords, setSeoKeywords] = useState("");
  const [addingPost, setAddingPost] = useState(false);
  const [updatingPost, setUpdatingPost] = useState(false);
  const [addPostMessage, setAddPostMessage] = useState("");

  const [categories, setCategories] = useState([]); 
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [addingCategory, setAddingCategory] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [savingUser, setSavingUser] = useState(false);

  const [editingPost, setEditingPost] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      router.push("/");
      return;
    }

    axios
      .get("http://localhost:5000/api/dashboard", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then(() => {
        setChecking(false);
      })
      .catch(() => {
        localStorage.removeItem("token");
        router.push("/");
      });
  }, [router]);

  const loadCategories = async () => {
    setLoadingCategories(true);
    try {
      const res = await fetch("http://localhost:5000/api/categories", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      });
      if (!res.ok) throw new Error(`Error: ${res.status}`);
      const data = await res.json();
      setCategories(data);
    } catch (err) {
      console.error("Failed to load categories", err);
    } finally {
      setLoadingCategories(false);
    }
  };

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/categories", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        });
        if (!res.ok) throw new Error(`Error: ${res.status}`);
        const data = await res.json();
        setCategories(data);
      } catch (err) {
        console.error("Failed to load categories", err);
      }
    };
  
    loadCategories();
  }, []);

  useEffect(() => {
    if (currentPage === "users") {
      loadUsers();
    }
  }, [currentPage]);
  
  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch("http://localhost:5000/api/users", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error("Failed to load users", err);
    } finally {
      setLoadingUsers(false);
    }
  };
  
  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/");
  };

  const loadBlogs = () => {
    setCurrentPage("blogs");
    setLoadingPosts(true);
  
    axios
      .get("http://space-x.local/wp-json/wp/v2/posts", {
        headers: {
          Authorization: `Basic ${btoa("sahil:YOUR_APP_PASSWORD")}`,
        },
      })
      .then((res) => {
        if (Array.isArray(res.data)) {
          setPosts(res.data);
        } else {
          console.warn("Unexpected posts response:", res.data);
          setPosts([]);
        }
        setLoadingPosts(false);
      })
      .catch((err) => {
        console.error("Failed to load posts:", err.message || err);
        setLoadingPosts(false);
      });
  };
  
  if (checking) {
    return null;
  }

  const fetchPostAndEdit = async (postId) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/posts/${postId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
  
      const fullPost = res.data;
  
      handleEditPost(fullPost);
    } catch (err) {
      console.error("Failed to fetch post for edit:", err);
      alert(err.response?.data?.message || "Failed to load post for editing");
    }
  };
  
  const handleAddPost = async (e) => {
    e.preventDefault();
  
    if (!newTitle.trim() || !newContent.trim()) {
      setAddPostMessage("❌ Title and Content cannot be empty.");
      return;
    }
  
    if (metaTitle.trim().length > 60) {
      setAddPostMessage("❌ Meta Title should be 60 characters or less.");
      return;
    }
  
    if (metaDescription.trim().length > 160) {
      setAddPostMessage("❌ Meta Description should be 160 characters or less.");
      return;
    }
  
    setAddingPost(true);
    setAddPostMessage("");
  
    try {
      const formData = new FormData();
      formData.append("title", newTitle.trim());
      formData.append("content", newContent.trim());
      formData.append("metaTitle", metaTitle?.trim() || "");
      formData.append("metaDescription", metaDescription?.trim() || "");
      formData.append("excerpt", excerpt?.trim() || "");
      formData.append("seoKeywords", seoKeywords?.trim() || "");
  
      if (imageFile) {
        formData.append("image", imageFile);
      }
  
      formData.append("categories", JSON.stringify(selectedCategories));
  
      const res = await axios.post(
        "http://localhost:5000/api/posts",
        formData,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );
  
      if (res.status === 201 && res.data?.post) {
        setAddPostMessage(`✅ Post "${res.data.post.title}" created successfully!`);
  
        setNewTitle("");
        setMetaTitle("");
        setMetaDescription("");
        setExcerpt("");
        setSeoKeywords("");
        setNewContent("");
        setImageFile(null);
        setSelectedCategories([]);
  
        setCurrentPage("blogs");
        loadBlogs();
      } else {
        setAddPostMessage("Unexpected response from server.");
      }
    } catch (err) {
      console.error("Post creation failed:", err);
  
      const message =
        err.response?.data?.message ||
        err.message ||
        "❌ Failed to create post (server error).";
  
      setAddPostMessage(message);
    } finally {
      setAddingPost(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
  
    const title = e.target.title.value.trim();
    const slug = e.target.slug.value.trim();
  
    if (!title || !slug) {
      alert("❌ Both title and slug are required");
      return;
    }
  
    setAddingCategory(true);
  
    try {
      const res = await fetch("http://localhost:5000/api/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ title, slug }),
      });
  
      const data = await res.json();
  
      if (!res.ok) {
        console.error("Server error:", data);
        throw new Error(data.message || "Failed to create category");
      }
  
      alert(`✅ Category created: ${data.category.name}`);
  
      e.target.reset();
  
      loadCategories();
    } catch (err) {
      console.error("Error creating category:", err);
      alert(`❌ ${err.message}`);
    } finally {
      setAddingCategory(false);
    }
  };

  const handleEditCategory = async (e) => {
    e.preventDefault();
  
    const title = e.target.title.value.trim();
    const slug = e.target.slug.value.trim();
  
    if (!title || !slug) {
      alert("Both title and slug are required");
      return;
    }
  
    if (!editingCategory) {
      alert("No category selected for editing");
      return;
    }
  
    setAddingCategory(true);
  
    try {
      const res = await fetch(`http://localhost:5000/api/categories/${editingCategory.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ title, slug }),
      });
  
      const data = await res.json();
  
      if (!res.ok) throw new Error(data.message || "Failed to update category");
  
      alert(`✅ Category updated: ${data.category.name}`);
      setEditingCategory(null);
      e.target.reset();
      loadCategories();
    } catch (err) {
      console.error(err);
      alert(err.message);
    } finally {
      setAddingCategory(false);
    }
  };
  
  const handleDeleteCategory = async (id) => {
    if (!confirm("Are you sure you want to delete this category?")) return;
  
    try {
      const res = await fetch(`http://localhost:5000/api/categories/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
  
      const data = await res.json();
  
      if (!res.ok) throw new Error(data.message || "Failed to delete category");
  
      alert("✅ Category deleted");
      loadCategories();
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };
    
  const handleUpdatePost = async (e) => {
    e.preventDefault();

    setUpdatingPost(true);
  
    const formData = new FormData();
    formData.append("title", newTitle.trim());
    formData.append("content", newContent.trim());
    formData.append("excerpt", excerpt.trim());
    formData.append("metaTitle", metaTitle.trim());
    formData.append("metaDescription", metaDescription.trim());
    formData.append("seoKeywords", seoKeywords.trim());
  
    if (imageFile) {
      formData.append("image", imageFile);
    }
  
    formData.append("categories", JSON.stringify(selectedCategories));
  
    try {
      await axios.put(
        `http://localhost:5000/api/posts/${editingPost.id}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );
  
      setCurrentPage("blogs");
      setEditingPost(null);
      setNewTitle("");
      setNewContent("");
      setExcerpt("");
      setMetaTitle("");
      setMetaDescription("");
      setSeoKeywords("");
      setImageFile(null);
      setSelectedCategories([]);
      loadBlogs();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || "Failed to update post");
    } finally {
      setUpdatingPost(false);
    }
  };
    
  const handleDeletePost = async (postId) => {
    if (!confirm("Are you sure you want to delete this post?")) return;
  
    try {
      await axios.delete(`http://localhost:5000/api/posts/${postId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      loadBlogs();
    } catch (err) {
      console.error(err);
      alert("Failed to delete post");
    }
  };

  const handleEditPost = (post) => {
    setEditingPost(post);
  
    setNewTitle(post.title || "");
    setNewContent(stripHtml(post.content || ""));
    setExcerpt(stripHtml(post.excerpt || ""));
  
    setMetaTitle(post.meta_title || "");
    setMetaDescription(post.meta_description || "");
    setSeoKeywords(post.seo_keywords || "");
  
    setImageFile(null);
    setSelectedCategories(post.categories || []);
    setCurrentPage("editPost");
  };

  const handleEditUser = async (
    e,
    editingUser,
    setEditingUser,
    setSavingUser,
    loadUsers
  ) => {
    e.preventDefault();
  
    const email = e.target.email.value.trim();
    const password = e.target.password.value.trim();
  
    if (!email) {
      alert("Email is required");
      return;
    }
  
    setSavingUser(true);
  
    try {
      const body = { email };
      if (password) body.password = password; // only include if entered
  
      const res = await fetch(
        `http://localhost:5000/api/users/${editingUser.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify(body),
        }
      );
  
      const data = await res.json();
  
      if (!res.ok) throw new Error(data.message || "Failed to update user");
  
      alert(`✅ User updated: ${data.user.nicename}`);
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      console.error(err);
      alert(err.message);
    } finally {
      setSavingUser(false);
    }
  };
  
  const handleDeleteUser = async (id) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    try {
      const res = await fetch(`http://localhost:5000/api/users/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to delete user");
      alert("✅ User deleted");
      loadUsers();
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  };
         
  return (
    <div className="grid grid-cols-[220px_1fr] grid-rows-[60px_1fr] min-h-screen font-sans">
      <header className="col-span-2 flex items-center justify-between px-6 bg-indigo-700 text-white shadow">
        <h1 className="text-xl font-bold tracking-wide flex items-center gap-1">
          <CircleUserRound size={30} className="bg-black rounded-full mb-1" />
          Admin Dashboard
        </h1>
        <button
          onClick={handleLogout}
          className="bg-gray-50 text-black px-2 py-1 rounded-md text-md hover:bg-black hover:text-white transition active:scale-95 flex items-center gap-1 font-medium cursor-pointer"
        >
          LogOut <LogOut size={17} />
        </button>
      </header>

      <aside className="bg-gray-900 text-gray-100 p-4 space-y-6">
        <nav className="flex flex-col gap-2">
          <hr className="-mx-4 border-t border-gray-500" />
          <button
            onClick={() => setCurrentPage("dashboard")}
            className={`px-3 py-2 rounded transition flex items-center gap-2 font-medium w-full text-left cursor-pointer ${
              currentPage === "dashboard"
                ? "bg-indigo-600 text-white"
                : "hover:bg-indigo-600"
            }`}
          >
            <LayoutDashboard size={20} /> Dashboard
          </button>
          <hr className="-mx-4 border-t border-gray-500" />
          <button
            onClick={() => setCurrentPage("users")}
            className={`px-3 py-2 rounded transition flex items-center gap-2 font-medium w-full text-left cursor-pointer ${
              currentPage === "users"
                ? "bg-indigo-600 text-white"
                : "hover:bg-indigo-600"
            }`}
          >
            <Users size={20} className="mb-1"/> Users
          </button>
          <hr className="-mx-4 border-t border-gray-500" />
          <button
            onClick={loadBlogs}
            className={`px-3 py-2 rounded transition flex items-center gap-2 font-medium w-full text-left cursor-pointer ${
              currentPage === "blogs"
                ? "bg-indigo-600 text-white"
                : "hover:bg-indigo-600"
            }`}
          >
            <FileText size={20} className="mb-1"/> Blogs
          </button>
          <hr className="-mx-4 border-t border-gray-500" />
          <button
            onClick={() => {
              setCurrentPage("addBlogs");
              setNewTitle("");
              setNewContent("");
              setAddPostMessage("");
            }}
            className={`px-3 py-2 rounded transition flex items-center gap-2 font-medium w-full text-left cursor-pointer ${
              currentPage === "addBlogs"
                ? "bg-indigo-600 text-white"
                : "hover:bg-indigo-600"
            }`}
          >
            <PlusCircle size={20} className="mb-0.5"/> Add Blogs
          </button>
          <hr className="-mx-4 border-t border-gray-500" />
          <button
            onClick={() => setCurrentPage("category")}
            className={`px-3 py-2 rounded transition flex items-center gap-2 font-medium w-full text-left cursor-pointer ${
              currentPage === "category"
                ? "bg-indigo-600 text-white"
                : "hover:bg-indigo-600"
            }`}
          >
            <Grid2x2Plus size={20} className="mb-0.5"/> Add Category
          </button>
          <hr className="-mx-4 border-t border-gray-500"/>
        </nav>
      </aside>

      <main className="bg-gray-200 p-6 overflow-y-auto">
        {currentPage === "dashboard" && (
          <>
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-1">
             <Smile size={40} className="mb-1" fill="yellow"/> Welcome to the Dashboard
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white shadow rounded-lg p-4 space-y-2 border border-gray-300 transition hover:scale-105">
                <div className="flex items-center gap-1 text-indigo-700">
                  <Users size={22} className="mb-1"/>
                  <h3 className="text-lg font-semibold">Users</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Manage and view all registered users.
                </p>
              </div>

              <div className="bg-white shadow rounded-lg p-4 space-y-2 border border-gray-300 transition hover:scale-105">
                <div className="flex items-center gap-1 text-indigo-700">
                  <FileText size={20} />
                  <h3 className="text-lg font-semibold">Blogs</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Review and publish blog posts from WordPress.
                </p>
              </div>

              <div className="bg-white shadow rounded-lg p-4 space-y-2 border border-gray-300 transition hover:scale-105">
                <div className="flex items-center gap-1 text-indigo-700">
                  <PlusCircle size={20} />
                  <h3 className="text-lg font-semibold">Add Blogs</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Create and publish a new blog post.
                </p>
              </div>
            </div>
          </>
        )}

        {currentPage === "blogs" && (
          <>
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
             <img
               src="/images/CRM-LOGO.png"
               alt="Admin"
               className="w-10 h-10 object-cover mb-0.5"
             />Blog Posts
            </h2>
        
            {loadingPosts ? (
              <p>Loading posts...</p>
            ) : posts.length === 0 ? (
              <p>No posts found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white shadow rounded">
                  <thead>
                    <tr className="bg-indigo-300 text-left text-black text-sm uppercase">
                      <th className="py-3 px-4">Title</th>
                      <th className="py-3 px-4 border-l border-black">Excerpt</th>
                      <th className="py-3 px-4 border-l border-black">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posts.map((post) => (
                      <tr key={post.id} className="border-t">
                        <td className="py-3 px-4 font-medium text-gray-800">
                          {post.title.rendered}
                        </td>
                        <td className="py-3 px-4 text-gray-600 border-l border-black">
                          <div
                            className="line-clamp-2"
                            dangerouslySetInnerHTML={{
                              __html:
                                post.excerpt?.rendered?.trim()
                                  ? post.excerpt.rendered
                                  : post.content?.rendered
                                      ?.split(" ")
                                      .slice(0, 30)
                                      .join(" ") + "...",
                            }}
                          />
                        </td>
                        <td className="py-3 px-4 border-l border-black">
                          <div className="flex space-x-2 divide-x divide-gray-500 divide-2">
                            <button
                              onClick={() => {
                                window.open(post.link, "_blank");
                              }}
                              className="text-indigo-600 hover:underline text-sm px-2 cursor-pointer"
                            >
                              Preview
                            </button>
                            <button
                              onClick={() => fetchPostAndEdit(post.id)}
                              className="text-green-600 hover:underline text-sm px-2 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeletePost(post.id)}
                              className="text-red-600 hover:underline text-sm px-2 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {currentPage === "addBlogs" && (
          <div className="max-w-xl mx-auto bg-white p-6 rounded-lg shadow space-y-4">
            <h2 className="text-2xl font-bold text-gray-800 text-center">
              Add Post
            </h2>
        
            <form onSubmit={handleAddPost} className="space-y-4 text-black">
              {addPostMessage && (
                <p
                  className={`text-sm text-center ${
                    addPostMessage.startsWith("")
                      ? "text-green-500"
                      : "text-red-500"
                  }`}
                >
                  {addPostMessage}
                </p>
              )}
        
              <div>
                <label className="font-medium">Title:</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-500 rounded bg-gray-100"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Enter post title"
                  required
                />
              </div>
        
              <div>
                <label className="font-medium">Meta Title:</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-500 rounded  bg-gray-100"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Enter meta title for SEO"
                />
                <p className={`text-sm ${metaTitle.length > 60 ? 'text-red-500' : 'text-gray-500'}`}>
                  {metaTitle.length}/60 characters
                </p>
              </div>
                              
              <div>
                <label className="font-medium">Meta Description:</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-500 rounded bg-gray-100 min-h-[80px]"
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Enter meta description for SEO"
                />
                <p className={`text-sm ${metaDescription.length > 160 ? 'text-red-500' : 'text-gray-500'}`}>
                  {metaDescription.length}/160 characters
                </p>
              </div>
  
              <div>
                <label className="font-medium">SEO Keywords:</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-500 rounded bg-gray-100"
                  value={seoKeywords}
                  onChange={(e) => setSeoKeywords(e.target.value)}
                  placeholder="Enter comma-separated SEO keywords"
                />
              </div>
        
              <div>
                <label className="font-medium">Excerpt:</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-500 rounded bg-gray-100 min-h-[80px]"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Enter short excerpt/summary for the post"
                />
              </div>
        
              <div>
                <label className="font-medium">Image:</label>
                <div className="flex items-center">
                  <input
                    type="text"
                    readOnly
                    value={imageFile ? imageFile.name : ""}
                    placeholder="No file chosen"
                    className="flex-1 p-2 border border-r-0 border-gray-500 rounded-l-lg bg-gray-100 text-sm focus:outline-none"
                  />
        
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files[0])}
                    id="post-image-upload"
                    className="hidden"
                  />
        
                  <label
                    htmlFor="post-image-upload"
                    className="bg-indigo-600 text-white px-3 py-2 rounded-r-lg font-semibold shadow hover:bg-indigo-700 transition cursor-pointer active:scale-95"
                  >
                    Choose
                  </label>
                </div>
              </div>

              <div>
               <label className="font-medium">Categories:</label>
               <div className="space-y-1">
                 {categories.map((cat) => (
                   <label key={cat.databaseId} className="flex items-center gap-2">
                     <input
                       type="checkbox"
                       value={cat.databaseId}
                       checked={selectedCategories.includes(cat.databaseId)}
                       onChange={(e) => {
                         const id = parseInt(e.target.value);
                         setSelectedCategories((prev) =>
                           e.target.checked
                             ? [...prev, id]
                             : prev.filter((c) => c !== id)
                         );
                       }}
                     />
                     <span>{cat.name}</span>
                   </label>
                 ))}
                </div>
              </div>

              <div>
                <label>Content:</label>
                <RichTextEditor content={newContent} setContent={setNewContent} />
              </div>

              <button
                type="submit"
                disabled={addingPost}
                className={`w-full bg-indigo-600 text-white font-semibold px-4 py-2 rounded hover:bg-indigo-700 ${
                  addingPost ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                {addingPost ? "Publishing..." : "Publish Post"}
              </button>
            </form>
          </div>
        )}

        {currentPage === "editPost" && (
          <div className="max-w-xl mx-auto bg-white p-6 rounded-lg shadow space-y-4">
            <h2 className="text-2xl font-bold text-gray-800 text-center">
              Edit Post
            </h2>
        
            <form onSubmit={handleUpdatePost} className="space-y-4 text-black">
        
              <div>
                <label className="font-medium">Title:</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-500 rounded bg-gray-100"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Enter post title"
                  required
                />
              </div>
        
              <div>
                <label className="font-medium">Meta Title:</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-500 rounded bg-gray-100"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Enter meta title for SEO"
                />
              </div>
        
              <div>
                <label className="font-medium">Meta Description:</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-500 rounded bg-gray-100 min-h-[80px]"
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  placeholder="Enter meta description for SEO"
                />
              </div>
        
              <div>
                <label className="font-medium">SEO Keywords:</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-500 rounded bg-gray-100"
                  value={seoKeywords}
                  onChange={(e) => setSeoKeywords(e.target.value)}
                  placeholder="Enter comma-separated SEO keywords"
                />
              </div>
        
              <div>
                <label className="font-medium">Excerpt:</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-500 rounded min-h-[80px] bg-gray-100"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Enter short excerpt/summary"
                />
              </div>
        
              <div>
                <label className="font-medium">Change Image:</label>
                <div className="flex items-center">
                  <input
                    type="text"
                    readOnly
                    value={
                      imageFile
                        ? imageFile.name
                        : editingPost?.featured_media_url
                        ? editingPost.featured_media_url.split("/").pop()
                        : ""
                    }
                    placeholder="No file chosen"
                    className="flex-1 p-2 border border-r-0 border-gray-500 rounded-l-lg bg-gray-100 text-sm focus:outline-none"
                  />
        
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setImageFile(e.target.files[0])}
                    id="edit-post-image-upload"
                    className="hidden"
                  />
        
                  <label
                    htmlFor="edit-post-image-upload"
                    className="bg-indigo-600 text-white px-3 py-2 rounded-r-lg font-semibold shadow hover:bg-blue-700 transition cursor-pointer active:scale-95"
                  >
                    Change
                  </label>
                </div>
              </div>
        
              <div>
                <label className="font-medium">Categories:</label>
                <div className="space-y-1">
                  {categories.map((cat) => (
                    <label key={cat.databaseId} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        value={cat.databaseId}
                        checked={selectedCategories.includes(cat.databaseId)}
                        onChange={(e) => {
                          const id = parseInt(e.target.value);
                          setSelectedCategories((prev) =>
                            e.target.checked
                              ? [...prev, id]
                              : prev.filter((c) => c !== id)
                          );
                        }}
                      />
                      <span>{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>
        
              <div>
                <label className="font-medium">Content:</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-500 rounded min-h-[150px] bg-gray-100"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Enter post content"
                  required
                />
              </div>
        
              <div className="flex space-x-2">
              <button
                type="submit"
                disabled={updatingPost}
                className={`bg-indigo-600 text-white font-semibold px-4 py-2 rounded hover:bg-indigo-700 ${
                  updatingPost ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                {updatingPost ? "Updating..." : "Update Post"}
              </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentPage("blogs");
                    setEditingPost(null);
                    setNewTitle("");
                    setNewContent("");
                    setExcerpt("");
                    setMetaTitle("");
                    setMetaDescription("");
                    setSeoKeywords("");
                    setImageFile(null);
                    setSelectedCategories([]);
                  }}
                  className="bg-red-600 text-white px-4 py-2 rounded transition hover:bg-red-700 cursor-pointer font-semibold active:scale-90"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {currentPage === "users" && (
          <div className="max-w-5xl mx-auto mt-6">
            <h2 className="text-3xl font-bold mb-6 text-center text-gray-700 tracking-wide">
              Users Management
            </h2>
        
            {loadingUsers ? (
              <p className="text-center text-gray-600">Loading users…</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-left text-gray-800 border-separate border-spacing-0 rounded-md overflow-hidden">
                  <thead>
                    <tr className="bg-indigo-600 text-white text-xs uppercase tracking-wider">
                      <th className="p-3 border-r border-white">ID</th>
                      <th className="p-3 border-r border-white">Username</th>
                      <th className="p-3 border-r border-white">Email</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr
                        key={user.id}
                        className="transition-colors duration-150 bg-white hover:bg-indigo-50"
                      >
                        <td className="p-3 border-r border-t border-gray-300">
                          {user.id}
                        </td>
                        <td className="p-3 border-r border-t border-gray-300">
                          {user.username}
                        </td>
                        <td className="p-3 border-r border-t border-gray-300">
                          {user.email}
                        </td>
                        <td className="p-3 border-t border-gray-300 space-x-2">
                          <button
                            onClick={() => setEditingUser(user)}
                            className="px-2 py-1 text-xs bg-yellow-400 rounded hover:bg-yellow-500 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
 
            {editingUser && (
              <div className="max-w-md mx-auto mt-6 bg-white shadow p-4 rounded text-black">
                <h3 className="text-lg font-bold mb-3 text-gray-700">
                  Edit User: {editingUser.username}
                </h3>
            
                <form
                  onSubmit={(e) =>
                    handleEditUser(e, editingUser, setEditingUser, setSavingUser, loadUsers)
                  }
                  className="space-y-3"
                >
                  <div>
                    <label className="block font-medium">Email:</label>
                    <input
                      name="email"
                      type="email"
                      defaultValue={editingUser.email}
                      className="w-full border border-gray-400 p-2 rounded"
                      required
                    />
                  </div>
            
                  <div>
                    <label className="block font-medium">New Password:</label>
                    <input
                      name="password"
                      type="password"
                      placeholder="Leave blank to keep current password"
                      className="w-full border border-gray-400 p-2 rounded"
                    />
                  </div>
            
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingUser}
                      className={`w-full bg-indigo-600 text-white font-semibold px-4 py-2 rounded hover:bg-indigo-700 ${
                        savingUser ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                      }`}
                    >
                      {savingUser ? "Saving..." : "Sava Changes"}
                    </button>
                    <button
                      type="submit"
                      disabled={savingUser}
                      className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 cursor-pointer"
                    >
                      {savingUser ? "Saving…" : "Save Changes"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

         </div>
        )}

        {currentPage === "category" && (
          <div className="max-w-3xl mx-auto p-4 bg-white shadow rounded-lg space-y-6 mt-5 text-black">
            <h2 className="text-2xl font-bold text-center text-gray-800">Category Management</h2>
        
            <form
              onSubmit={editingCategory ? handleEditCategory : handleAddCategory}
              className="space-y-3"
            >
              <div>
                <label className="block font-medium">Title :</label>
                <input
                  name="title"
                  type="text"
                  defaultValue={editingCategory?.name || ""}
                  placeholder="Enter category title"
                  className="w-full border border-gray-500 rounded p-2 bg-gray-100"
                  required
                />
              </div>
            
              <div>
                <label className="block font-medium">Slug :</label>
                <input
                  name="slug"
                  type="text"
                  defaultValue={editingCategory?.slug || ""}
                  placeholder="Enter category slug"
                  className="w-full border border-gray-500 rounded p-2 bg-gray-100"
                  required
                />
              </div>
            
              <button
                type="submit"
                disabled={addingCategory}
                className={`w-full font-semibold py-2 px-4 rounded mt-2 cursor-pointer ${
                  addingCategory
                    ? "bg-gray-400 text-white cursor-not-allowed"
                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                }`}
              >
                {addingCategory
                  ? editingCategory
                    ? "Saving…"
                    : "Adding…"
                  : editingCategory
                  ? "Save Changes"
                  : "Add Category"}
              </button>
            
              {editingCategory && (
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="w-full bg-gray-400 text-white font-semibold py-2 px-4 rounded hover:bg-gray-500 mt-2 cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </form>
 
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm text-left text-gray-700 border border-gray-300 mt-6">
                <thead className="bg-indigo-200 text-xs uppercase font-semibold">
                  <tr>
                    <th className="p-2 border">Title</th>
                    <th className="p-2 border">Slug</th>
                    <th className="p-2 border">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="p-3 text-center text-gray-500">
                        No categories yet
                      </td>
                    </tr>
                  ) : (
                    categories.map((cat) => (
                      <tr key={cat.id} className="hover:bg-indigo-50">
                        <td className="p-2 border">{cat.name}</td>
                        <td className="p-2 border">{cat.slug}</td>
                        <td className="p-2 border space-x-2">
                        <button
                          onClick={() => setEditingCategory(cat)}
                          className="px-2 py-1 text-sm bg-yellow-400 rounded hover:bg-yellow-500 cursor-pointer"
                        >
                          Edit
                        </button>
                        
                        <button
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="px-2 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 cursor-pointer"
                        >
                          Delete
                        </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
