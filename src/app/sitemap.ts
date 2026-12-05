import { MetadataRoute } from 'next'

const SITE_URL = 'https://japan.studio-imori.com'

// 主入口為 /visa-application（根路徑由 nginx 301 導向此頁）
const STATIC_ROUTES: Array<{
  path: string
  priority: number
  changeFrequency: 'weekly' | 'monthly'
}> = [{ path: '/visa-application', priority: 1.0, changeFrequency: 'weekly' }]

export default function sitemap(): MetadataRoute.Sitemap {
  return STATIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: new Date(),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }))
}
