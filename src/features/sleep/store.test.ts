import { useSleepStore } from './store'

describe('useSleepStore', () => {
  beforeEach(() => useSleepStore.setState({ nights: [], sleepingSince: null }))

  it('saves a night between going to bed and waking up', () => {
    const store = useSleepStore.getState()
    store.start(new Date(2026, 9, 9, 23, 0))
    const night = useSleepStore.getState().finish(4, new Date(2026, 9, 10, 6, 30))
    expect(night).toMatchObject({ quality: 4 })
    expect(useSleepStore.getState().nights).toHaveLength(1)
    expect(useSleepStore.getState().sleepingSince).toBeNull()
  })

  it('ignores a mis-tap and a forgotten wake-up', () => {
    const store = useSleepStore.getState()
    store.start(new Date(2026, 9, 9, 23, 0))
    expect(useSleepStore.getState().finish(3, new Date(2026, 9, 9, 23, 2))).toBeNull()
    store.start(new Date(2026, 9, 9, 23, 0))
    expect(useSleepStore.getState().finish(3, new Date(2026, 9, 10, 18, 0))).toBeNull()
    expect(useSleepStore.getState().nights).toHaveLength(0)
  })

  it('removes a night', () => {
    useSleepStore.getState().start(new Date(2026, 9, 9, 23, 0))
    const night = useSleepStore.getState().finish(2, new Date(2026, 9, 10, 7, 0))
    useSleepStore.getState().remove(night!.id)
    expect(useSleepStore.getState().nights).toHaveLength(0)
  })
})
