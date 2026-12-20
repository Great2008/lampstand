import { createRoot } from "react-dom/client";
import App from "./App";
import { installBugLog } from "./bugLog";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/600.css";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import "./styles.css";

installBugLog();
createRoot(document.getElementById("root")!).render(<App />);
