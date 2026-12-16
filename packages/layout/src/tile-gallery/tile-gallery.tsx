import { useState, type ReactElement } from 'react'
import {
  BACKGROUND_FILES,
  type BackgroundFile,
  type RouteState,
  type SignalMainColor,
  type SignalRepeaterColor,
  type SignalShuntingColor,
  type TileLayers
} from '../tile/layers.ts'
import {
  tilePresets,
  type TilePresetName
} from '../tile-presets/tile-presets.ts'
import { Tile } from '../tile/tile.tsx'
import { Checkbox } from '../ui/checkbox/checkbox.tsx'
import { SelectField } from '../ui/select-field/select-field.tsx'
import styles from './tile-gallery.module.css'

const ROUTE_STATES: readonly RouteState[] = ['off', 'busy', 'set', 'set-2']
const SIGNAL_MAIN_COLORS: readonly SignalMainColor[] = [
  'red',
  'green',
  'white',
  'white-red'
]
const SIGNAL_REPEATER_COLORS: readonly SignalRepeaterColor[] = [
  'orange',
  'green'
]
const SIGNAL_SHUNTING_COLORS: readonly SignalShuntingColor[] = ['blue', 'white']

const PRESETS = Object.entries(tilePresets) as [TilePresetName, TileLayers][]

// The empty option keeps what the preset defines.
const DEFAULT_LABEL = 'default'

// Every preset with controls for states and colours, to check tiles by hand.
export function TileGallery(): ReactElement {
  const [background, setBackground] = useState<BackgroundFile>()
  const [routeStraightState, setRouteStraightState] = useState<RouteState>()
  const [routeDiagonalState, setRouteDiagonalState] = useState<RouteState>()
  const [signalMainColor, setSignalMainColor] = useState<SignalMainColor>()
  const [signalRepeaterColor, setSignalRepeaterColor] =
    useState<SignalRepeaterColor>()
  const [signalShuntingColor, setSignalShuntingColor] =
    useState<SignalShuntingColor>()
  const [clickable, setClickable] = useState(true)
  const [pressed, setPressed] = useState<
    Partial<Record<TilePresetName, boolean>>
  >({})

  const togglePressed = (name: TilePresetName) => {
    setPressed(current => ({ ...current, [name]: !current[name] }))
  }

  return (
    <section className={styles.gallery}>
      <div className={styles.controls}>
        <SelectField
          label="Background"
          value={background}
          options={BACKGROUND_FILES}
          emptyLabel={DEFAULT_LABEL}
          onChange={setBackground}
        />
        <SelectField
          label="Straight route"
          value={routeStraightState}
          options={ROUTE_STATES}
          emptyLabel={DEFAULT_LABEL}
          onChange={setRouteStraightState}
        />
        <SelectField
          label="Diagonal route"
          value={routeDiagonalState}
          options={ROUTE_STATES}
          emptyLabel={DEFAULT_LABEL}
          onChange={setRouteDiagonalState}
        />
        <SelectField
          label="Main signal"
          value={signalMainColor}
          options={SIGNAL_MAIN_COLORS}
          emptyLabel={DEFAULT_LABEL}
          onChange={setSignalMainColor}
        />
        <SelectField
          label="Repeater signal"
          value={signalRepeaterColor}
          options={SIGNAL_REPEATER_COLORS}
          emptyLabel={DEFAULT_LABEL}
          onChange={setSignalRepeaterColor}
        />
        <SelectField
          label="Shunting signal"
          value={signalShuntingColor}
          options={SIGNAL_SHUNTING_COLORS}
          emptyLabel={DEFAULT_LABEL}
          onChange={setSignalShuntingColor}
        />
        <Checkbox
          label="Clickable"
          checked={clickable}
          onChange={setClickable}
        />
      </div>
      <div className={styles.grid}>
        {PRESETS.map(([name, layers]) => (
          <figure key={name} className={styles.item}>
            <div className={styles.tile}>
              <Tile
                layers={background ? { ...layers, background } : layers}
                routeStraightState={routeStraightState}
                routeDiagonalState={routeDiagonalState}
                signalMainColor={signalMainColor}
                signalRepeaterColor={signalRepeaterColor}
                signalShuntingColor={signalShuntingColor}
                clickable={clickable}
                pressed={pressed[name] ?? false}
                onPress={() => togglePressed(name)}
                buttonLabel={name}
              />
            </div>
            <figcaption className={styles.caption}>{name}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
