import './style.css';
import type {Metadata} from 'next';
export const metadata:Metadata={title:{default:'Monarch Dublaj',template:'%s | Monarch Dublaj'},description:'Monarch Dublaj ekibinin resmi dublaj ve topluluk platformu.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="tr"><body>{children}</body></html>}
