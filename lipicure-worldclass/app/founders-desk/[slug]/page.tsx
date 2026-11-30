import { notFound } from 'next/navigation';
import DynamicArticle from '@/components/content/DynamicArticle';
import { getContent, getByKind } from '@/lib/content';
export function generateStaticParams(){ return getByKind('founder').map(item=>({slug:item.slug})); }
export default async function Page({params}:{params:Promise<{slug:string}>}){ const {slug}=await params; const item=getContent('founder',slug); if(!item) notFound(); return <DynamicArticle item={item}/>; }
