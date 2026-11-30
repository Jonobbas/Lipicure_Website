import { notFound } from 'next/navigation';
import DynamicArticle from '@/components/content/DynamicArticle';
import { getByKind,getContent } from '@/lib/content';
export function generateStaticParams(){return getByKind('research').map(i=>({slug:i.slug}))}
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=getContent('research',slug);if(!item)notFound();return <DynamicArticle item={item}/>}
