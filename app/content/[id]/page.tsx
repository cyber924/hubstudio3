import MiloAdSlot from "../../../components/MiloAdSlot";
import {notFound} from 'next/navigation';
import {publication} from '../../../lib/server';
import {publishedProjects,SITE_ORIGIN,publicationUrl,photoUrl,excerpt,jsonLd,contentSchema} from '../../../lib/publication';
import {formats} from '../../../lib/types';
import ContentPreview from '../../ContentPreview';
import PrintButton from './PrintButton';
import './editorial.css';

export const dynamic='force-dynamic';

export async function generateMetadata({params}:any) {
  const {id}=await params,p=await publication(id);
  if(!p)return {title:'콘텐츠를 찾지 못했습니다',robots:{index:false,follow:false}};
  return {
    title:p.title+' | 허브3 웹진',
    description:excerpt(p),
    alternates:{canonical:publicationUrl(p)},
    robots:{index:true,follow:true},
    openGraph:{
      title:p.title,description:excerpt(p),url:publicationUrl(p),
      type:'article',locale:'ko_KR',siteName:'허브스튜디오3',
      images:p.imageIds.map(id=>({url:photoUrl(id),alt:p.title})),
      publishedTime:p.createdAt,modifiedTime:p.updatedAt
    },
    twitter:{card:p.imageIds.length?'summary_large_image':'summary',title:p.title,description:excerpt(p),images:p.imageIds.map(photoUrl)}
  };
}

export default async function Page({params}:any) {
  const {id}=await params,p=await publication(id);
  if(!p)notFound();
  const all=await publishedProjects();
  const related=all.filter(x=>x.publicationId!==id)
    .sort((a,b)=>Number(b.format===p.format)-Number(a.format===p.format)).slice(0,3);
  const article=p.format==='article';
  const recommendations=related.length>0&&(
    <section className="reading-related" aria-label="함께 읽을 이야기">
      <h2>함께 읽을 이야기</h2>
      <div>
        {related.map(x=><a href={'/content/'+x.publicationId} key={x.publicationId}>
          {x.imageIds[0]&&<img src={photoUrl(x.imageIds[0])} alt={x.title} loading="lazy"/>}
          <small>{formats[x.format].label}</small>
          <h3>{x.title}</h3>
        </a>)}
      </div>
    </section>
  );

  return (
    <main className={article?'public-reading public-reading--article':'public-reading'}>
      <div className="public-actions">
        <a className="brand" href="/">
          <span className="brand-symbol">h<span>3</span></span><b>HUB3 WEBZINE</b>
        </a>
        <div><a href="/">웹진 전체 보기</a><PrintButton/></div>
      </div>
      <nav className="reading-breadcrumb" aria-label="현재 위치">
        <a href="/">허브3 웹진</a><span aria-hidden="true">/</span>
        <a href={'/?type='+p.format}>{formats[p.format].label}</a>
      </nav>
      {article?(
        <div className="editorial-grid">
          <div className="editorial-primary">
            <ContentPreview project={p} publicReading/>
            {recommendations}
          </div>
          <aside className="editorial-sidebar" aria-label="기사 부가 정보 및 광고">
            <div className="editorial-sidebar-sticky">
              <MiloAdSlot slot="hubstudioai-detail"><section className="editorial-promo" aria-label="샘플 광고">
                <span className="editorial-ad-label">광고 · 샘플</span>
                <div className="editorial-promo-mark" aria-hidden="true"><span>h<span>3</span></span><i/><i/><i/></div>
                <p className="editorial-promo-eyebrow">HUB3 CREATIVE STUDIO</p>
                <h2>좋은 이야기를<br/>직접 만들어 보세요.</h2>
                <p>한 장의 사진에서 시작하는 전문 기사, 전자책과 소셜 콘텐츠 제작.</p>
                <a href="/studio" className="editorial-promo-button">스튜디오 바로가기 <span aria-hidden="true">↗</span></a>
                <small>광고 영역 디자인 예시 · 외부 광고 미연결</small>
              </section></MiloAdSlot>
              {p.content.sections?.length>0&&(
                <nav className="editorial-index" aria-label="기사 목차">
                  <span className="editorial-index-label">IN THIS ARTICLE</span>
                  <h2>이 글의 목차</h2>
                  {p.content.sections.slice(0,8).map((s,i)=>(
                    <a key={s.id} href={'#'+s.id}>
                      <span>{String(i+1).padStart(2,'0')}</span><span>{s.heading}</span>
                    </a>
                  ))}
                </nav>
              )}
              <a className="editorial-home-link" href="/">다른 기사 더 읽기 <span aria-hidden="true">→</span></a>
            </div>
          </aside>
        </div>
      ):(
        <><ContentPreview project={p} publicReading/>{recommendations}</>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(contentSchema(p))}}/>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd({
        '@context':'https://schema.org','@type':'BreadcrumbList',
        itemListElement:[
          {'@type':'ListItem',position:1,name:'허브3 웹진',item:SITE_ORIGIN},
          {'@type':'ListItem',position:2,name:p.title,item:publicationUrl(p)}
        ]
      })}}/>
    </main>
  );
}
