import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { api, ApiError, type ProductInput } from '../api'
import { CATEGORIES, GRADES, hasBattery } from '../catalog'
import AdminNav from '../components/AdminNav'
import ProductPhoto from '../components/ProductPhoto'
import { ErrorState, Loading } from '../components/StateMessage'
import { productRules, toFormValues, toProductInput, type ProductFormValues } from '../productForm'
import type { Product } from '../types'

/** Add (/admin/products/new) or edit (/admin/products/:id/edit) a product. */
export default function AdminProductForm() {
  const { id } = useParams()
  const product = useQuery({ queryKey: ['product', id], queryFn: () => api.getProduct(id!), enabled: id !== undefined })
  const images = useQuery({ queryKey: ['images'], queryFn: api.getImages })

  const loading = images.isPending || (id !== undefined && product.isPending)
  const error = images.error ?? (id !== undefined ? product.error : null)

  return (
    <>
      <AdminNav />
      <Link to="/admin/products" className="back-link">
        ← Back to products
      </Link>
      {loading && !error && <Loading />}
      {error &&
        (error instanceof ApiError && error.status === 404 ? (
          <div className="panel state-message">This device was not found.</div>
        ) : (
          <ErrorState message={error.message} />
        ))}
      {!loading && !error && <ProductForm key={id ?? 'new'} product={id ? product.data : undefined} images={images.data ?? []} />}
    </>
  )
}

function Field({ label, error, name, children }: { label: string; error?: string; name: string; children: ReactNode }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`.trim()}>
      <label htmlFor={`product-${name}`}>{label}</label>
      {children}
      {error && (
        <span className="field-error" data-testid={`product-form-${name}-error`}>
          {error}
        </span>
      )}
    </div>
  )
}

function ProductForm({ product, images }: { product?: Product; images: string[] }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ProductFormValues>({ defaultValues: toFormValues(product) })

  const category = watch('category')
  const image = watch('image')
  const accessory = category !== '' && !hasBattery(category)
  useEffect(() => {
    if (accessory) setValue('battery', '')
  }, [accessory, setValue])

  const save = useMutation({
    mutationFn: (input: ProductInput) => (product ? api.updateProduct(product.id, input) : api.createProduct(input)),
    onSuccess: (saved) => {
      for (const key of ['products', 'product', 'quote', 'overview']) queryClient.invalidateQueries({ queryKey: [key] })
      navigate('/admin/products', { state: { saved: saved.name } })
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) return
      for (const [field, message] of Object.entries(error.fields)) setError(field as keyof ProductFormValues, { message })
    },
  })

  const input = (name: keyof ProductFormValues) => ({
    id: `product-${name}`,
    'data-testid': `product-form-${name}-input`,
    'aria-invalid': errors[name] ? true : undefined,
  })
  const formError = save.error && !(save.error instanceof ApiError && save.error.status === 422) ? save.error : null

  return (
    <form
      className="panel product-form"
      noValidate
      onSubmit={handleSubmit((values) => save.mutate(toProductInput(values)))}
      aria-label={product ? `Edit ${product.name}` : 'Add product'}
    >
      <div className="page-heading">
        <h1>{product ? `Edit ${product.name}` : 'Add product'}</h1>
        {product && <span className="mono muted">ID {product.id}</span>}
      </div>
      {formError && (
        <p className="notice error" role="alert">
          {formError.message}
        </p>
      )}
      <div className="form-grid">
        <div className="form-fields">
          <Field label="Name" name="name" error={errors.name?.message}>
            <input type="text" {...register('name', { validate: productRules.name })} {...input('name')} />
          </Field>
          <div className="field-row">
            <Field label="Category" name="category" error={errors.category?.message}>
              <select {...register('category', { validate: productRules.category })} {...input('category')}>
                <option value="">Choose a category</option>
                {CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Condition grade" name="grade" error={errors.grade?.message}>
              <select {...register('grade', { validate: productRules.grade })} {...input('grade')}>
                <option value="">Choose a grade</option>
                {GRADES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.value} · {item.meaning}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="field-row">
            <Field label={accessory ? 'Battery (accessories have none)' : 'Battery health (%)'} name="battery" error={errors.battery?.message}>
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                placeholder={accessory ? 'No battery' : '0 to 100'}
                {...register('battery', { validate: productRules.battery, disabled: accessory })}
                {...input('battery')}
              />
            </Field>
            <Field label="Price (VND)" name="price" error={errors.price?.message}>
              <input type="number" min={1} step={1} {...register('price', { validate: productRules.price })} {...input('price')} />
            </Field>
            <Field label="Stock" name="stock" error={errors.stock?.message}>
              <input type="number" min={0} step={1} {...register('stock', { validate: productRules.stock })} {...input('stock')} />
            </Field>
          </div>
          <Field label="Description" name="description" error={errors.description?.message}>
            <textarea rows={4} {...register('description', { validate: productRules.description })} {...input('description')} />
          </Field>
        </div>
        <div className="form-photo">
          <Field label="Photo" name="image" error={errors.image?.message}>
            <select {...register('image')} {...input('image')}>
              <option value="">No photo</option>
              {images.map((path) => (
                <option key={path} value={path}>
                  {path.replace('images/', '')}
                </option>
              ))}
            </select>
          </Field>
          <ProductPhoto image={image || null} name="Selected photo" />
          <p className="muted small">Choose one of the photos in seed/images/, or no photo. There is no upload.</p>
        </div>
      </div>
      <div className="form-actions">
        <button type="submit" className="button primary" disabled={save.isPending} data-testid="product-form-save-button">
          {save.isPending ? 'Saving...' : product ? 'Save changes' : 'Add product'}
        </button>
        <Link to="/admin/products" className="button secondary">
          Cancel
        </Link>
      </div>
    </form>
  )
}
