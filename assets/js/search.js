(function () {
  const script = document.currentScript;
  const input = document.getElementById("search-query");
  const status = document.getElementById("search-status");
  const results = document.getElementById("search-results");
  let indexPromise;
  let request = 0;

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch(script.dataset.index).then(function (response) {
        if (!response.ok) throw new Error(`Search index request failed: ${response.status}`);
        return response.json();
      }).catch(function (error) {
        indexPromise = null;
        throw error;
      });
    }
    return indexPromise;
  }

  async function search() {
    const currentRequest = ++request;
    const query = input.value.trim().toLowerCase();
    results.replaceChildren();
    if (!query) {
      status.textContent = "Enter a search term to find posts.";
      return;
    }
    status.textContent = "Searching posts...";
    try {
      const posts = await loadIndex();
      if (currentRequest !== request) return;
      const terms = query.split(/\s+/);
      const matches = posts.filter(function (post) {
        const text = [post.title, post.description, post.content, ...(post.categories || [])].join(" ").toLowerCase();
        return terms.every(function (term) { return text.includes(term); });
      });
      status.textContent = `${matches.length} ${matches.length === 1 ? "post" : "posts"} found.`;
      for (const post of matches) {
        const item = document.createElement("li");
        item.className = "search-result";
        const link = document.createElement("a");
        link.href = post.url;
        link.className = "search-result-link";
        link.textContent = post.title;
        const date = document.createElement("p");
        date.className = "text-sm text-gray-600";
        date.textContent = post.date;
        const description = document.createElement("p");
        description.textContent = post.description;
        item.append(link, date, description);
        results.append(item);
      }
    } catch (error) {
      if (currentRequest !== request) return;
      console.error("Search could not load the post index.", error);
      status.textContent = "Search is unavailable. Please try again.";
    }
  }

  input.addEventListener("input", search);
})();
