import { CampaignForm } from './_components/campaign-form'

export default function NewCampaignPage() {
  return (
    <div className="max-w-xl">
      <h1 className="mb-1 text-xl font-semibold">Nova vaquinha</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Depois de criar, você recebe o link para compartilhar.
      </p>
      <CampaignForm />
    </div>
  )
}
