const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const axios = require("axios");
const https = require("https");
const multer = require("multer");
const { GraphQLClient, gql } = require("graphql-request");
const app = express();
const upload = multer();

app.use(cors());
app.use(express.json());

const ADMIN_USERNAME = "sahil";
const ADMIN_PASSWORD = "sahil";

const JWT_SECRET = "supersecretkey";
const JWT_EXPIRES_IN = "2h";

const USE_HTTPS = false;
const WP_HOST = "space-x.local";
const WP_GRAPHQL_URL = `${USE_HTTPS ? "https" : "http"}://${WP_HOST}/graphql`;
const WP_REST_MEDIA_URL = `${USE_HTTPS ? "https" : "http"}://${WP_HOST}/wp-json/wp/v2/media`;
const WP_REST_POSTS_URL = `${USE_HTTPS ? "https" : "http"}://${WP_HOST}/wp-json/wp/v2/posts`;

const agent = new https.Agent({ rejectUnauthorized: false });

const WP_USERNAME = "sahil";
const WP_APP_PASSWORD = "UHJtTnWCDvRV0Kfs1c4sUyCL";
const wpAuthHeader = Buffer.from(`${WP_USERNAME}:${WP_APP_PASSWORD}`).toString("base64");

const graphqlClient = new GraphQLClient(WP_GRAPHQL_URL, {
  headers: {
    Authorization: `Basic ${wpAuthHeader}`,
  },
  agent,
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    res.json({ message: "Login successful", token });
  } else {
    res.status(401).json({ message: "Invalid credentials" });
  }
});

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

app.get("/api/dashboard", authenticate, (req, res) => {
  res.json({ message: `Welcome ${req.user.username} to the admin dashboard` });
});

async function checkWPGraphQL() {
  try {
    await graphqlClient.request(`query { generalSettings { title } }`);
    return true;
  } catch (err) {
    console.error("WPGraphQL unreachable:", err.message);
    return false;
  }
}

async function getGlobalPostId(postId) {
  const query = gql`
    query GetPostId($id: ID!) {
      post(id: $id, idType: DATABASE_ID) {
        id
      }
    }
  `;
  const data = await graphqlClient.request(query, { id: String(postId) });
  return data?.post?.id;
}

app.post("/api/posts",authenticate,upload.single("image"),async (req, res) => {
    const { title, content, metaTitle, metaDescription, excerpt, seoKeywords, } = req.body;

    let categories = [];
    try {
      categories = JSON.parse(req.body.categories || "[]");
    } catch {
      categories = [];
    }

    if (!title?.trim() || !content?.trim()) {
      return res
        .status(400)
        .json({ message: "Title and content are required" });
    }

    if (!(await checkWPGraphQL())) {
      return res
        .status(500)
        .json({ message: "WordPress GraphQL not reachable" });
    }

    try {
      let imageTag = "";
      if (req.file) {
        const mediaRes = await axios.post(
          WP_REST_MEDIA_URL,
          req.file.buffer,
          {
            headers: {
              Authorization: `Basic ${wpAuthHeader}`,
              "Content-Disposition": `attachment; filename="${req.file.originalname}"`,
              "Content-Type": req.file.mimetype,
            },
            httpsAgent: agent,
          }
        );

        const imageUrl = mediaRes.data.source_url;
        imageTag = `<img src="${imageUrl}" alt="${title}" style="max-width:530px;height:auto;margin-bottom:1em;" />`;
      }

      let finalContent = "";

      if (excerpt?.trim()) {
        finalContent += `<h2>${excerpt.trim()}</h2>\n`;
      }

      if (seoKeywords?.trim()) {
        finalContent += `<!-- SEO Keywords: ${seoKeywords.trim()} -->\n`;
      }

      finalContent += imageTag + content.trim();

      const createPostMutation = gql`
        mutation CreatePost(
          $title: String!
          $content: String!
          $categories: [PostCategoriesNodeInput!]
        ) {
          createPost(
            input: {
              title: $title
              content: $content
              status: PUBLISH
              categories: { nodes: $categories }
            }
          ) {
            post {
              id
              databaseId
              title
              content
            }
          }
        }
      `;

      const createVariables = {
        title: title.trim(),
        content: finalContent,
        categories: categories.map((id) => ({ id: String(id) })),
      };

      const createResponse = await graphqlClient.request(
        createPostMutation,
        createVariables
      );
      const post = createResponse.createPost.post;

      const metaPayload = {
        meta_title: metaTitle?.trim() || "",
        meta_description: metaDescription?.trim() || "",
        seo_keywords: seoKeywords?.trim() || "",
      };

      const patchData = {
        meta: metaPayload,
        excerpt: excerpt?.trim() ? `<p>${excerpt.trim()}</p>` : "",
      };

      await axios.post(
        `${WP_REST_POSTS_URL}/${post.databaseId}`,
        patchData,
        {
          headers: {
            Authorization: `Basic ${wpAuthHeader}`,
          },
          httpsAgent: agent,
        }
      );

      res.status(201).json({ message: "✅ Post created!", post });
    } catch (err) {
      console.error(
        "Create Post Error:",
        err.response?.data || err.message,
        err.stack
      );
      res.status(500).json({ message: "❌ Failed to create post" });
    }
  }
);

app.get("/api/users", authenticate, async (req, res) => {
  try {
    const GET_USERS_QUERY = gql`
      query {
        users {
          nodes {
            id
            databaseId
            username
            email
          }
        }
      }
    `;

    const response = await graphqlClient.request(GET_USERS_QUERY);

    const users = response.users.nodes.map((user) => ({
      id: user.databaseId,
      username: user.username,
      email: user.email || null,
    }));

    res.json(users);
  } catch (err) {
    console.error(
      "Fetch Users GraphQL Error:",
      err.response?.errors || err.message
    );
    res.status(500).json({
      message: "❌ Failed to fetch users",
      error: err.response?.errors || err.message,
    });
  }
});

app.put("/api/users/:id", authenticate, async (req, res) => {
  const { id } = req.params;
  const { email, password } = req.body;

  if (!email?.trim()) {
    return res.status(400).json({ message: "Email is required." });
  }

  try {
    const input = {
      id,
      email: email.trim(),
    };

    if (password?.trim()) {
      input.password = password.trim();
    }

    const UPDATE_USER_MUTATION = gql`
      mutation UpdateUser($id: ID!, $email: String!, $password: String) {
        updateUser(input: { id: $id, email: $email, password: $password }) {
          user {
            id
            databaseId
            email
            nicename
          }
        }
      }
    `;

    const response = await graphqlClient.request(UPDATE_USER_MUTATION, input);

    const user = response?.updateUser?.user;

    if (!user) {
      return res.status(500).json({ message: "Failed to update user." });
    }

    res.json({
      message: `✅ User updated: ${user.nicename}`,
      user,
    });
  } catch (err) {
    console.error("Update User Error:", err.message);
    res.status(500).json({ message: "Failed to update user." });
  }
});

app.delete("/api/users/:id", authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    const response = await axios.delete(
      `${USE_HTTPS ? "https" : "http"}://${WP_HOST}/wp-json/wp/v2/users/${id}?reassign=1&force=true`,
      {
        headers: {
          Authorization: `Basic ${wpAuthHeader}`,
        },
        httpsAgent: agent,
      }
    );

    res.json({ message: "✅ User deleted.", response: response.data });
  } catch (err) {
    console.error("Delete User Error:", err.message);
    res.status(500).json({ message: "Failed to delete user." });
  }
});

app.get("/api/categories", authenticate, async (req, res) => {
  if (!(await checkWPGraphQL())) {
    return res.status(500).json({ message: "WordPress GraphQL not reachable" });
  }

  const query = gql`
    query {
      categories(first: 100) {
        nodes {
          id
          databaseId
          name
          slug
        }
      }
    }
  `;

  try {
    const data = await graphqlClient.request(query);
    res.json(data.categories.nodes);
  } catch (err) {
    console.error("Fetch Categories Error:", err.message, err.stack);
    res.status(500).json({ message: "Failed to fetch categories" });
  }
});

app.post("/api/categories", authenticate, async (req, res) => {
  const { title, slug } = req.body;

  if (!title?.trim() || !slug?.trim()) {
    return res.status(400).json({
      message: "❌ Both title and slug are required.",
    });
  }

  if (!(await checkWPGraphQL())) {
    return res.status(503).json({
      message: "🚨 WordPress GraphQL endpoint not reachable.",
    });
  }

  try {
    const CREATE_CATEGORY_MUTATION = gql`
      mutation CreateCategory($name: String!, $slug: String!) {
        createCategory(
          input: {
            name: $name
            slug: $slug
          }
        ) {
          category {
            id
            databaseId
            name
            slug
          }
        }
      }
    `;

    const variables = {
      name: title.trim(),
      slug: slug.trim(),
    };

    const response = await graphqlClient.request(
      CREATE_CATEGORY_MUTATION,
      variables
    );

    const category = response?.createCategory?.category;

    if (!category) {
      console.error("GraphQL response:", response);
      return res.status(500).json({
        message: "❌ Category creation failed: No category returned.",
      });
    }

    return res.status(201).json({
      message: `Category '${category.name}' created successfully.`,
      category,
    });

  } catch (err) {
    console.error(
      "Create Category GraphQL Error:",
      err.response?.errors || err.message,
      err.stack
    );

    return res.status(500).json({
      message: "❌ Failed to create category.",
      error: err.response?.errors || err.message,
    });
  }
});

app.put("/api/categories/:id", authenticate, async (req, res) => {
  const { id } = req.params;
  const { title, slug } = req.body;

  if (!title?.trim() || !slug?.trim()) {
    return res.status(400).json({
      message: "❌ Both title and slug are required.",
    });
  }

  if (!(await checkWPGraphQL())) {
    return res.status(503).json({
      message: "🚨 WordPress GraphQL endpoint not reachable.",
    });
  }

  try {
    const UPDATE_CATEGORY_MUTATION = gql`
      mutation UpdateCategory($id: ID!, $name: String!, $slug: String!) {
        updateCategory(
          input: {
            id: $id
            name: $name
            slug: $slug
          }
        ) {
          category {
            id
            databaseId
            name
            slug
          }
        }
      }
    `;

    const variables = {
      id: id,
      name: title.trim(),
      slug: slug.trim(),
    };

    const response = await graphqlClient.request(
      UPDATE_CATEGORY_MUTATION,
      variables
    );

    const category = response?.updateCategory?.category;

    if (!category) {
      return res.status(500).json({
        message: "❌ Failed to update category: No category returned.",
      });
    }

    return res.status(200).json({
      message: `Category '${category.name}' updated successfully.`,
      category,
    });
  } catch (err) {
    console.error(
      "Update Category Error:",
      err.response?.errors || err.message
    );

    return res.status(500).json({
      message: "❌ Failed to update category.",
      error: err.response?.errors || err.message,
    });
  }
});

app.delete("/api/categories/:id", authenticate, async (req, res) => {
  const { id } = req.params;

  if (!(await checkWPGraphQL())) {
    return res.status(503).json({
      message: "🚨 WordPress GraphQL endpoint not reachable.",
    });
  }

  try {
    const DELETE_CATEGORY_MUTATION = gql`
      mutation DeleteCategory($id: ID!) {
        deleteCategory(input: { id: $id }) {
          deletedId
        }
      }
    `;

    const variables = { id: id };

    const response = await graphqlClient.request(
      DELETE_CATEGORY_MUTATION,
      variables
    );

    const deletedId = response?.deleteCategory?.deletedId;

    if (!deletedId) {
      return res.status(500).json({
        message: "❌ Failed to delete category: No deletedId returned.",
      });
    }

    return res.status(200).json({
      message: `Category deleted successfully.`,
      deletedId,
    });
  } catch (err) {
    console.error(
      "Delete Category Error:",
      err.response?.errors || err.message
    );

    return res.status(500).json({
      message: "❌ Failed to delete category.",
      error: err.response?.errors || err.message,
    });
  }
});

app.get("/api/posts/:id", authenticate, async (req, res) => {
  const { id } = req.params;

  if (!(await checkWPGraphQL())) {
    return res.status(500).json({ message: "WordPress GraphQL not reachable" });
  }

  try {
    const query = gql`
      query GetPost($id: ID!) {
        post(id: $id, idType: DATABASE_ID) {
          id
          databaseId
          title
          content
          excerpt
          featuredImage {
            node {
              sourceUrl
            }
          }
          categories {
            nodes {
              databaseId
              name
            }
          }
          metaTitle
          metaDescription
          seoKeywords
        }
      }
    `;

    const variables = { id };

    const data = await graphqlClient.request(query, variables);

    const post = data.post;

    res.json({
      id: post.databaseId,
      title: post.title,
      content: post.content,
      excerpt: post.excerpt,
      featured_media_url: post.featuredImage?.node?.sourceUrl || "",
      categories: post.categories?.nodes.map((cat) => cat.databaseId) || [],
      meta_title: post.metaTitle || "",
      meta_description: post.metaDescription || "",
      seo_keywords: post.seoKeywords || "",
    });
  } catch (err) {
    console.error("GraphQL Get Post Error:", err.response?.data || err.message, err.stack);
    res.status(500).json({ message: "Failed to fetch post" });
  }
});

app.put("/api/posts/:id", authenticate, upload.single("image"), async (req, res) => {
  const { id } = req.params;
  const {
    title,
    content,
    excerpt,
    metaTitle,
    metaDescription,
    seoKeywords
  } = req.body;

  let categories = [];
  try {
    categories = JSON.parse(req.body.categories || "[]");
  } catch {
    categories = [];
  }

  if (!title?.trim() || !content?.trim()) {
    return res.status(400).json({ message: "Title and content are required" });
  }

  if (!(await checkWPGraphQL())) {
    return res.status(500).json({ message: "WordPress GraphQL not reachable" });
  }

  try {
    const globalId = await getGlobalPostId(id);
    if (!globalId) {
      return res.status(404).json({ message: "Post not found" });
    }

    let imageTag = "";

    if (req.file) {
      const mediaRes = await axios.post(
        WP_REST_MEDIA_URL,
        req.file.buffer,
        {
          headers: {
            Authorization: `Basic ${wpAuthHeader}`,
            "Content-Disposition": `attachment; filename=\"${req.file.originalname}\"`,
            "Content-Type": req.file.mimetype,
          },
          httpsAgent: agent,
        }
      );
      const imageUrl = mediaRes.data.source_url;
      imageTag = `<img src="${imageUrl}" alt="${title}" style="max-width:530px;height:auto;margin-bottom:1em;" />`;
    }

    let updatedContent = "";

    if (excerpt?.trim()) {
      updatedContent += `<h2>${excerpt.trim()}</h2>\n`;
    }

    if (imageTag) {
      updatedContent += `${imageTag}\n`;
    }

    updatedContent += `<p>${content.trim()}</p>`;

    const mutation = gql`
      mutation UpdatePost(
        $id: ID!,
        $title: String!,
        $content: String!,
        $categories: [PostCategoriesNodeInput!]
      ) {
        updatePost(input: {
          id: $id,
          title: $title,
          content: $content,
          categories: { nodes: $categories }
        }) {
          post {
            id
            title
            content
          }
        }
      }
    `;

    const variables = {
      id: globalId,
      title: title.trim(),
      content: updatedContent,
      categories: categories.map(c => ({ id: String(c) })),
    };

    const gqlResult = await graphqlClient.request(mutation, variables);
    const updatedPost = gqlResult.updatePost.post;

    const patchData = {};
    if (excerpt?.trim()) {
      patchData.excerpt = `<p>${excerpt.trim()}</p>`;
    }

    const metaPayload = {};
    if (metaTitle?.trim()) metaPayload.meta_title = metaTitle.trim();
    if (metaDescription?.trim()) metaPayload.meta_description = metaDescription.trim();
    if (seoKeywords?.trim()) metaPayload.seo_keywords = seoKeywords.trim();

    if (Object.keys(metaPayload).length > 0) {
      patchData.meta = metaPayload;
    }

    if (Object.keys(patchData).length > 0) {
      await axios.post(
        `${WP_REST_POSTS_URL}/${id}`,
        patchData,
        {
          headers: {
            Authorization: `Basic ${wpAuthHeader}`,
          },
          httpsAgent: agent,
        }
      );
    }

    res.json({ message: "Post updated!", post: updatedPost });
  } catch (err) {
    console.error("Update Post Error:", err.response?.data || err.message, err.stack);
    res.status(500).json({ message: "Failed to update post" });
  }
});

app.delete("/api/posts/:id", authenticate, async (req, res) => {
  const { id } = req.params;

  try {
    const isGraphQLReady = await checkWPGraphQL();
    if (!isGraphQLReady) {
      return res.status(503).json({ message: "WordPress GraphQL is not reachable" });
    }

    const globalId = await getGlobalPostId(id);
    if (!globalId) {
      console.warn(`No globalId found for databaseId: ${id}`);
      return res.status(404).json({ message: `Post with ID ${id} not found` });
    }

    const mutation = gql`
      mutation DeletePost($id: ID!) {
        deletePost(input: { id: $id, forceDelete: true }) {
          deletedId
          post {
            id
            title
          }
        }
      }
    `;

    const variables = { id: globalId };

    const result = await graphqlClient.request(mutation, variables);

    const deletedId = result?.deletePost?.deletedId;
    const deletedPostTitle = result?.deletePost?.post?.title || "";

    if (!deletedId) {
      return res.status(500).json({
        message: "Delete failed: No deletedId returned",
        debug: result,
      });
    }

    res.status(200).json({
      message: `Post deleted successfully`,
      deletedId,
      deletedPostTitle,
    });
  } catch (err) {
    console.error("Delete Post Error:", err.response?.errors || err.message, err.stack);

    if (err?.response?.errors) {
      return res.status(500).json({
        message: "Failed to delete post",
        errors: err.response.errors,
      });
    }

    res.status(500).json({
      message: "Failed to delete post",
      error: err.message,
    });
  }
});

app.listen(5000, () => {
  console.log(`Backend running at: http://localhost:5000`);
  console.log(`Talking to WordPress: ${WP_GRAPHQL_URL}`);
});
