import {Navigate,useLocation} from "react-router-dom";
export default function PrivacyPage(){return <Navigate to={useLocation().pathname.startsWith("/app/")?"/app/legal/privacy":"/legal/privacy"} replace/>;}
