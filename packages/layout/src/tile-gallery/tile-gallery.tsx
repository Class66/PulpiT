import { Fragment, useState, type ReactElement } from 'react'
import { MAX_SYMBOL_LENGTH } from '../desk-layout/desk-layout.ts'
import {
  BACKGROUND_FILES,
  isTurnout,
  turnoutRouteStates,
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
import { useTurnout } from '../tile/use-turnout.ts'
import { Checkbox } from '../ui/checkbox/checkbox.tsx'
import { SelectField } from '../ui/select-field/select-field.tsx'
import { TextField } from '../ui/text-field/text-field.tsx'
import styles from './tile-gallery.module.css'

const ROUTE_STATES: readonly RouteState[] = ['off', 'busy', 'locked', 'set']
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

// Values chosen in the controls; undefined keeps the tile's own.
type Overrides = {
  background?: BackgroundFile
  routeStraightState?: RouteState
  routeDiagonalState?: RouteState
  signalMainColor?: SignalMainColor
  signalRepeaterColor?: SignalRepeaterColor
  signalShuntingColor?: SignalShuntingColor
  // Drawn on every tile with a place for it.
  symbol: string
  clickable: boolean
}

type GalleryItemProps = {
  name: TilePresetName
  layers: TileLayers
  overrides: Overrides
}

// One preset. A turnout throws its points for a second on a click; other tiles only toggle pressed.
function GalleryItem({
  name,
  layers,
  overrides
}: GalleryItemProps): ReactElement {
  const [pressed, setPressed] = useState(false)
  const turnout = useTurnout()
  const { background, ...props } = overrides

  const routes = isTurnout(layers)
    ? turnoutRouteStates(turnout.pressed, turnout.moving)
    : undefined
  const isPressed = routes ? turnout.pressed : pressed
  const handlePress = routes
    ? turnout.press
    : () => setPressed(current => !current)

  return (
    <figure className={styles.item}>
      <div className={styles.tile}>
        <Tile
          {...props}
          layers={background ? { ...layers, background } : layers}
          routeStraightState={
            props.routeStraightState ?? routes?.routeStraightState
          }
          routeDiagonalState={
            props.routeDiagonalState ?? routes?.routeDiagonalState
          }
          pressed={isPressed}
          onPress={handlePress}
          buttonLabel={name}
        />
      </div>
      <figcaption className={styles.label}>
        {/* Preset names are long camelCase: let them wrap between words. */}
        {name.split(/(?=[A-Z])/).map((word, index) => (
          <Fragment key={index}>
            <wbr />
            {word}
          </Fragment>
        ))}
      </figcaption>
    </figure>
  )
}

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
  const [symbol, setSymbol] = useState('')
  const [clickable, setClickable] = useState(true)

  const overrides: Overrides = {
    background,
    routeStraightState,
    routeDiagonalState,
    signalMainColor,
    signalRepeaterColor,
    signalShuntingColor,
    symbol,
    clickable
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
        <TextField
          inline
          label="Symbol"
          value={symbol}
          maxLength={MAX_SYMBOL_LENGTH}
          onChange={setSymbol}
        />
        <Checkbox
          label="Clickable"
          checked={clickable}
          onChange={setClickable}
        />
      </div>
      <div className={styles.grid}>
        {PRESETS.map(([name, layers]) => (
          <GalleryItem
            key={name}
            name={name}
            layers={layers}
            overrides={overrides}
          />
        ))}
      </div>
    </section>
  )
}
