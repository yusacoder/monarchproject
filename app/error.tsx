'use client';
export default function ErrorPage({reset}:{error:Error;reset:()=>void}){return <main className="container panel"><h1>Bir hata oluştu.</h1><p>Lütfen tekrar deneyin.</p><button className="btn" onClick={reset}>Tekrar dene</button></main>}
