import { SocietyData } from '../models/society.models';

export const seedData: SocietyData = {
  societyName: 'Monica Classic Apartment',
  phases: [
    { id: 'phase-1', name: 'Phase 1' },
    { id: 'phase-2', name: 'Phase 2' },
  ],
  wings: [
    { id: 'p1-a', phaseId: 'phase-1', name: 'Wing A', totalFloors: 4 },
    { id: 'p1-b', phaseId: 'phase-1', name: 'Wing B', totalFloors: 4 },
    { id: 'p2-a', phaseId: 'phase-2', name: 'Wing A', totalFloors: 5 },
    { id: 'p2-b', phaseId: 'phase-2', name: 'Wing B', totalFloors: 5 },
  ],
  flats: [],
  memberAccounts: [],
  residentColors: {
    owner: '#16866d',
    tenant: '#bd641b',
  },
  notifications: [],
};

const ownerNames = ['Amit Patil', 'Neha Deshmukh', 'Rahul Kulkarni', 'Priya Shah'];
const tenantNames = ['Vikas Sharma', 'Sneha Joshi', 'Arjun Mehta', 'Pooja Nair'];

for (const wing of seedData.wings) {
  for (let floor = 1; floor <= wing.totalFloors; floor++) {
    for (let unit = 1; unit <= 2; unit++) {
      const index = seedData.flats.length;
      const isOwnerLiving = index % 3 !== 0;
      seedData.flats.push({
        id: `${wing.id}-${floor}-${unit}`,
        phaseId: wing.phaseId,
        wingId: wing.id,
        floorNumber: floor,
        flatNo: `${wing.name.replace('Wing ', '')}-${floor}0${unit}`,
        flatType: unit === 1 ? '1 BHK' : '2 BHK',
        ownerName: ownerNames[index % ownerNames.length],
        ownerPhone: `987650${String(index).padStart(4, '0')}`,
        isOwnerLiving,
        tenantName: isOwnerLiving ? '' : tenantNames[index % tenantNames.length],
        tenantPhone: isOwnerLiving ? '' : `982200${String(index).padStart(4, '0')}`,
        vehicles:
          index % 2 === 0
            ? [
                {
                  id: `vehicle-${index}-4`,
                  type: '4W',
                  vehicleNumber: `MH12AB${String(1000 + index).padStart(4, '0')}`,
                  name: 'Hyundai i20',
                },
              ]
            : [
                {
                  id: `vehicle-${index}-2`,
                  type: '2W',
                  vehicleNumber: `MH14XY${String(2000 + index).padStart(4, '0')}`,
                  name: 'Honda Activa',
                },
              ],
      });
    }
  }

  seedData.memberAccounts = [
    {
      id: 'account-member',
      flatId: seedData.flats[0].id,
      residentType: 'Owner',
      residentName: seedData.flats[0].ownerName,
      phone: seedData.flats[0].ownerPhone,
      username: 'member',
      password: 'member123',
      active: true,
    },
  ];
}
