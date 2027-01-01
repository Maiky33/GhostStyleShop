import { THEME_STORAGE_KEY } from "@/lib/theme";

export function ThemeScript() {
  const code = `try{var p=location.pathname;if(p!=='/login'&&p!=='/register'&&localStorage.getItem('${THEME_STORAGE_KEY}')==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark'}}catch(e){}`;

  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
