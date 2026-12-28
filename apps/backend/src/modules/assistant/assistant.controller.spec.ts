import { AssistantController } from './assistant.controller';
import { CatalogService } from '../catalog/catalog.service';

describe('AssistantController', () => {
  const sampleProducts = [
    {
      id: '1',
      name: 'Crisp Green Broccoli',
      categoryName: 'Fresh Vegetables',
      categorySlug: 'fresh-vegetables',
      shortDescription: 'Chilled florets',
      minPrice: 60,
      discountPercent: 20,
    },
    {
      id: '2',
      name: 'Hybrid Green Cucumber',
      categoryName: 'Fresh Vegetables',
      categorySlug: 'fresh-vegetables',
      shortDescription: 'Cool salad staple',
      minPrice: 30,
      discountPercent: 15,
    },
    {
      id: '3',
      name: 'Hass Avocado',
      categoryName: 'Exotic Fruits',
      categorySlug: 'exotic-fruits',
      shortDescription: 'Creamy avocado',
      minPrice: 120,
      discountPercent: 10,
    },
  ];

  const mockCatalog = {
    listProducts: jest.fn().mockResolvedValue({ data: sampleProducts }),
  } as unknown as CatalogService;

  it('respects user budget and grounds results strictly in live catalogue', async () => {
    const controller = new AssistantController(mockCatalog);
    const result = await controller.suggest({ prompt: 'healthy salad', budget: 100 });

    expect(result.groundedInLiveInventory).toBe(true);
    expect(result.totalEstimatedPrice).toBeLessThanOrEqual(100);
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions.map((s) => s.name)).not.toContain('Hass Avocado');
  });
});
