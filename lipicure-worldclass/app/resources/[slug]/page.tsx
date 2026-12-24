import {notFound} from 'next/navigation';import DynamicArticle from '@/components/content/DynamicArticle';import {getByKind,getContent} from '@/lib/content';
export function generateStaticParams(){return getByKind('resource').map(i=>({slug:i.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){ const item=getContent('resource',(await params).slug); return item ? { title: `${item.title} | LipiCure`, description: item.excerpt } : {}; }
export default async function Page({params}:{params:Promise<{slug:string}>}){const item=getContent('resource',(await params).slug);if(!item)notFound();return <DynamicArticle item={item}/>}
