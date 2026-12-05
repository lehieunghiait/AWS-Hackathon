import { imageUrl } from '../api'

/** Product photo from seed/images/, or a neutral placeholder when the product has none. */
export default function ProductPhoto({ image, name, dimmed = false }: { image: string | null; name: string; dimmed?: boolean }) {
  const src = imageUrl(image)
  return (
    <div className={`product-photo ${dimmed ? 'is-dimmed' : ''}`.trim()}>
      {src ? <img src={src} alt={name} loading="lazy" /> : <div className="photo-placeholder">No photo</div>}
    </div>
  )
}
