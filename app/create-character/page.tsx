import { redirect } from 'next/navigation'

/** The wardrobe has taken the place of the old character page. Saved links still work. */
export default function CreateCharacterPage() {
  redirect('/wardrobe')
}
