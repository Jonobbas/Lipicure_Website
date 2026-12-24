import { notFound } from 'next/navigation';
import DynamicArticle from '@/components/content/DynamicArticle';
import { getContent, getByKind } from '@/lib/content';
export function generateStaticParams(){ return getByKind('founder').map(item=>({slug:item.slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){ const item=getContent('founder',(await params).slug); return item ? { title: `${item.title} | LipiCure`, description: item.excerpt } : {}; }
export default async function Page({params}:{params:Promise<{slug:string}>}){ const item=getContent('founder',(await params).slug); if(!item) notFound(); return <DynamicArticle item={item}/>; }
