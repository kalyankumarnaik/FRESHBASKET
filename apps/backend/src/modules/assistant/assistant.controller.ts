import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { aiAssistantQuerySchema } from '@freshbasket/validation';
import { Public } from '../../common/decorators/public.decorator';
import { CatalogService } from '../catalog/catalog.service';

@ApiTags('AI Shopping Assistant')
@Controller('assistant')
export class AssistantController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @Post('suggest')
  async suggest(@Body() body: unknown) {
    const parsed = aiAssistantQuerySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message));
    }

    const q = parsed.data.prompt.toLowerCase();
    const budget = parsed.data.budget;
    const all = await this.catalog.listProducts({
      citySlug: parsed.data.citySlug,
      inStockOnly: true,
      limit: 50,
    });

    let matched = all.data;
    if (q.includes('salad') || q.includes('healthy') || q.includes('diet') || q.includes('green')) {
      matched = all.data.filter((p) =>
        ['broccoli', 'cucumber', 'spinach', 'carrot', 'avocado', 'kiwi', 'lemon', 'capsicum'].some(
          (k) => p.name.toLowerCase().includes(k),
        ),
      );
    } else if (q.includes('sambar') || q.includes('curry') || q.includes('cooking')) {
      matched = all.data.filter((p) =>
        ['tomato', 'onion', 'potato', 'okra', 'chilli', 'coriander', 'drumstick', 'brinjal', 'beans'].some(
          (k) => p.name.toLowerCase().includes(k),
        ),
      );
    } else if (q.includes('fruit') || q.includes('breakfast') || q.includes('sweet')) {
      matched = all.data.filter((p) =>
        ['fresh-fruits', 'seasonal-fruits', 'exotic-fruits', 'fruit-combos'].includes(p.categorySlug),
      );
    } else if (q.includes('deal') || q.includes('save') || q.includes('cheap') || q.includes('offer')) {
      matched = [...all.data].sort((a, b) => b.discountPercent - a.discountPercent);
    } else {
      const tokens = q.split(/\s+/).filter((t) => t.length >= 3);
      const filtered = all.data.filter((p) =>
        tokens.some(
          (t) =>
            p.name.toLowerCase().includes(t) ||
            p.categoryName.toLowerCase().includes(t) ||
            p.shortDescription.toLowerCase().includes(t),
        ),
      );
      if (filtered.length > 0) matched = filtered;
    }

    // Fit within budget if provided
    const picked: typeof matched = [];
    let runningTotal = 0;
    for (const item of matched) {
      if (picked.length >= 6) break;
      if (budget && runningTotal + item.minPrice > budget) continue;
      picked.push(item);
      runningTotal += item.minPrice;
    }

    const summary =
      picked.length > 0
        ? `Based on live FreshBasket catalogue & stock${budget ? ` under ₹${budget}` : ''}, here are ${picked.length} fresh picks totalling ₹${runningTotal}.`
        : 'No in-stock items matched that exact budget/query. Try broadening your request.';

    return {
      reply: summary,
      totalEstimatedPrice: runningTotal,
      groundedInLiveInventory: true,
      suggestions: picked,
    };
  }
}
