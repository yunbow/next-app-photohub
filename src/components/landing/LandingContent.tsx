'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useTranslations } from '@/lib/i18n/use-translations'
import {
  ArrowRight,
  FolderTree,
  HardDrive,
  Heart,
  ImagePlus,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react'

const featureItems = [
  {
    key: 'upload',
    icon: Upload,
    accent: 'bg-pink-500/10 text-pink-600 dark:text-pink-300',
  },
  {
    key: 'organize',
    icon: FolderTree,
    accent: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  {
    key: 'share',
    icon: Share2,
    accent: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  },
  {
    key: 'storage',
    icon: HardDrive,
    accent: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  },
] as const

const trustItems = [
  { key: 'privacy', icon: LockKeyhole },
  { key: 'map', icon: MapPin },
  { key: 'conversation', icon: MessageCircle },
] as const

export function LandingContent() {
  const { t } = useTranslations()

  return (
    <div className="flex flex-col overflow-hidden">
      <section className="bg-background relative border-b">
        <div className="container mx-auto grid min-h-[calc(100svh-4rem)] items-center gap-10 px-4 py-12 md:grid-cols-[0.95fr_1.05fr] md:py-16 lg:gap-14">
          <div className="max-w-2xl">
            <div className="bg-card text-muted-foreground mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
              <Sparkles className="text-primary h-4 w-4" />
              <span>{t('landing.hero.badge')}</span>
            </div>
            <h1 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl lg:text-6xl">
              {t('landing.hero.title')}
            </h1>
            <p className="text-muted-foreground mt-6 max-w-xl text-lg leading-8">
              {t('landing.hero.subtitle')}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="gap-2">
                <Link href="/register">
                  {t('common.getStarted')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">{t('common.login')}</Link>
              </Button>
            </div>
            <div className="mt-8 grid max-w-lg grid-cols-3 gap-3 text-sm">
              <div>
                <p className="text-2xl font-bold">4</p>
                <p className="text-muted-foreground">{t('landing.hero.stats.features')}</p>
              </div>
              <div>
                <p className="text-2xl font-bold">3</p>
                <p className="text-muted-foreground">{t('landing.hero.stats.privacy')}</p>
              </div>
              <div>
                <p className="text-2xl font-bold">2</p>
                <p className="text-muted-foreground">{t('landing.hero.stats.languages')}</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="bg-card shadow-primary/10 relative aspect-[16/11] overflow-hidden rounded-md border shadow-2xl">
              <Image
                src="/brand/landing-hero.png"
                alt=""
                fill
                priority
                className="object-cover"
                sizes="(min-width: 1024px) 54vw, 100vw"
              />
            </div>
            <div className="bg-card/95 absolute right-4 -bottom-5 left-4 grid grid-cols-3 gap-2 rounded-md border p-3 shadow-lg backdrop-blur">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-pink-600" />
                <span className="truncate text-xs font-medium">
                  {t('landing.hero.preview.favorites')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-700 dark:text-teal-300" />
                <span className="truncate text-xs font-medium">
                  {t('landing.hero.preview.private')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ImagePlus className="h-4 w-4 text-amber-700 dark:text-amber-300" />
                <span className="truncate text-xs font-medium">
                  {t('landing.hero.preview.albums')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-primary text-sm font-semibold">{t('landing.features.eyebrow')}</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              {t('landing.features.title')}
            </h2>
            <p className="text-muted-foreground mt-4">{t('landing.features.description')}</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featureItems.map((item) => {
              const Icon = item.icon

              return (
                <div key={item.key} className="bg-card rounded-md border p-5">
                  <div className={`mb-5 inline-flex rounded-md p-3 ${item.accent}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-semibold">
                    {t(`landing.features.${item.key}.title`)}
                  </h3>
                  <p className="text-muted-foreground mt-3 text-sm leading-6">
                    {t(`landing.features.${item.key}.description`)}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="bg-muted/40 border-y py-20">
        <div className="container mx-auto grid gap-10 px-4 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <p className="text-primary text-sm font-semibold">{t('landing.trust.eyebrow')}</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              {t('landing.trust.title')}
            </h2>
            <p className="text-muted-foreground mt-4 max-w-xl leading-7">
              {t('landing.trust.description')}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {trustItems.map((item) => {
              const Icon = item.icon

              return (
                <div key={item.key} className="bg-card rounded-md border p-5">
                  <Icon className="text-primary h-7 w-7" />
                  <h3 className="mt-5 font-semibold">{t(`landing.trust.${item.key}.title`)}</h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-6">
                    {t(`landing.trust.${item.key}.description`)}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="bg-card flex flex-col items-start justify-between gap-6 rounded-md border p-6 sm:p-8 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{t('landing.cta.title')}</h2>
              <p className="text-muted-foreground mt-2">{t('landing.cta.description')}</p>
            </div>
            <Button asChild size="lg" className="shrink-0 gap-2">
              <Link href="/register">
                {t('common.getStarted')}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
