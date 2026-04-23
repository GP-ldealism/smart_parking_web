interface ParkingLot {
  id: number
  name: string
  address: string
  longitude: number
  latitude: number
  totalSpace: number
  freeSpace: number
  rate: number
  openTime: string
  status: number
}

interface ParkingSpace {
  id: number
  parkingLotId: number
  spaceNo: string
  type: number
  status: number
}
// 生成停车场数据
export const generateMockParkingLots = (total: number = 50): ParkingLot[] => {
  const names = ['中央停车场', '东门停车场', '西门停车场', '南门停车场', '北门停车场', 
                 '地下停车场', '立体停车场', '临时停车场', 'VIP停车场', '员工停车场']
  const addresses = ['中山路123号', '解放路456号', '建设路789号', '人民路321号', 
                     '和平路654号', '复兴路987号', '世纪大道111号', '长江路222号']
  
  return Array.from({ length: total }, (_, i) => ({
    id: i + 1,
    name: `${names[i % names.length]}${Math.floor(i / names.length) + 1}号`,
    address: `${addresses[i % addresses.length]}${i + 1}号`,
    longitude: 116.397428 + (Math.random() - 0.5) * 0.1,
    latitude: 39.90923 + (Math.random() - 0.5) * 0.1,
    totalSpace: 50 + Math.floor(Math.random() * 450),
    freeSpace: 10 + Math.floor(Math.random() * 100),
    rate: 5 + Math.floor(Math.random() * 20),
    openTime: '00:00-24:00',
    status: Math.random() > 0.2 ? 1 : 0  // 80% 运营中
  }))
}

// 生成车位数据
export const generateMockParkingSpaces = (parkingLotId: number, totalSpaces: number = 100): ParkingSpace[] => {
  return Array.from({ length: totalSpaces }, (_, i) => ({
    id: i + 1,
    parkingLotId,
    spaceNo: `${String(Math.floor(i / 20) + 1).padStart(2, '0')}${String((i % 20) + 1).padStart(2, '0')}`,
    type: Math.floor(Math.random() * 3) + 1, // 1:普通 2:充电 3:残疾人
    status: Math.random() > 0.3 ? 1 : 0  // 70% 空闲
  }))
}

// 缓存所有数据
const allParkingLots = generateMockParkingLots(50)