import fetch from "node-fetch";
import "dotenv/config";
import { fetchRepoData } from "../frontend/src/services/github.js";


// paste your fetchRepoData and githubGet functions here
// then at the bottom add:


const repoData = await fetchRepoData("https://github.com/facebook/react");
console.log("Repo name:", repoData.name);
console.log("Language:", repoData.language);
console.log("Files fetched:", repoData.files.length);
console.log("File paths:", repoData.files.map(f => f.path));