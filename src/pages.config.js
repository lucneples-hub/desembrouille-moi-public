import DesembrouilleMoi from './pages/DesembrouilleMoi';
import Profile from './pages/Profile';
import __Layout from './Layout.jsx';


export const PAGES = {
    "DesembrouilleMoi": DesembrouilleMoi,
    "Profile": Profile,
}

export const pagesConfig = {
    mainPage: "DesembrouilleMoi",
    Pages: PAGES,
    Layout: __Layout,
};