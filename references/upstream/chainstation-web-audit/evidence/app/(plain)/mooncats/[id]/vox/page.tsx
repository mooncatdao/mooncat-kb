/* eslint @next/next/no-sync-scripts: 0 */
import getIpfsFile from 'lib/getIpfsFile'
import getMoonCatData from 'lib/getMoonCatData'
import { notFound } from 'next/navigation'
import Script from 'next/script'

const CID = 'bafybeifxqtzf635xy3q3lrp2cygrz2vatregvtnfe2dsl4jskjyuneexzu'

type Props = {
  params: Promise<{ id: string }>
}

export default async function Page({ params }: Props) {
  const { id } = await params
  const rescueOrder = parseInt(id)
  if (Number.isNaN(rescueOrder) || rescueOrder < 0) notFound()
  const rs = await getIpfsFile(CID, `/${rescueOrder}.vox`)
  if (rs == null) notFound()
  const voxSerialized = Buffer.from(rs.data).toString('base64')

  const moonCat = getMoonCatData(rescueOrder)
  if (!moonCat) notFound()

  return (
    <>
      <script
        type="importmap"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            imports: {
              'three': 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js',
              'VOXLoader': '/VOXLoader.js',
              'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/',
            },
          }),
        }}
      />
      <div
        id="mooncat-data"
        data-pose={moonCat.pose}
        data-facing={moonCat.facing}
        data-hue={moonCat.hueName}
        data-vox={voxSerialized}
      />
      <Script strategy="lazyOnload" type="module" src="/vox.js" />
    </>
  )
}
