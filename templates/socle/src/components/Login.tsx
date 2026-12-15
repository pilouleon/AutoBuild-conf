// Écran de connexion à l'image du prospect (premier écran montré en démo).
import { agence, app, brand } from '../mockup'
import { BrandMark } from './Layout'
import { Button, Input } from './ui'
import { Label } from './ui/label'

function emailDomain(): string {
  const url = brand.url ?? ''
  if (/^https?:\/\//.test(url)) return url.replace(/^https?:\/\/(www\.)?/, '').replace(/[/:].*$/, '')
  return `${brand.nomEntreprise.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '')}.fr`
}

export function Login({ onLogin }: { onLogin: () => void }) {
  const prenom = (app.utilisateur.nom.split(' ')[0] ?? 'prenom').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  return (
    <div className="grid min-h-screen bg-background font-brand lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex items-center gap-2.5">
          <BrandMark size="h-8" />
          {!brand.logo && <span className="text-sm font-semibold">{brand.nomEntreprise}</span>}
        </div>
        <div className="flex flex-1 items-center justify-center">
          <form
            noValidate
            className="grid w-full max-w-xs gap-6"
            onSubmit={(e) => {
              e.preventDefault()
              onLogin()
            }}
          >
            <div className="grid gap-1 text-center">
              <h1 className="text-2xl font-semibold tracking-tight">Connexion</h1>
              <p className="text-sm text-muted-foreground">Accédez à votre espace {brand.nomEntreprise}</p>
            </div>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label>Adresse e-mail</Label>
                <Input type="email" defaultValue={`${prenom}@${emailDomain()}`} />
              </div>
              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label>Mot de passe</Label>
                  <a href="#" onClick={(e) => e.preventDefault()} className="ml-auto text-sm text-muted-foreground underline-offset-4 hover:underline">
                    Oublié ?
                  </a>
                </div>
                <Input type="password" defaultValue="maquette" />
              </div>
              <Button type="submit" className="w-full">
                Se connecter
              </Button>
            </div>
          </form>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {agence.nom} — {agence.mention}
        </p>
      </div>
      <div className="relative hidden flex-col justify-end gap-4 bg-secondary p-12 text-secondary-fg lg:flex">
        <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight">{app.titre}</h2>
        {(brand.slogan || app.sousTitre) && <p className="max-w-md text-base opacity-75">{brand.slogan || app.sousTitre}</p>}
      </div>
    </div>
  )
}
