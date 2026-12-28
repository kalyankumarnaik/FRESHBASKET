import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogService, ProductQueryParams } from './catalog.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Catalogue')
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @Get('categories')
  listCategories() {
    return this.catalog.listCategories();
  }

  @Public()
  @Get('banners')
  listBanners(@Query('placement') placement?: string) {
    return this.catalog.listBanners(placement);
  }

  @Public()
  @Get('products/suggestions')
  suggestions(@Query('q') q: string) {
    return this.catalog.getSuggestions(q);
  }

  @Public()
  @Get('products')
  listProducts(
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('city') citySlug?: string,
    @Query('minPrice') minPrice?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('inStock') inStock?: string,
    @Query('featured') featured?: string,
    @Query('bestSeller') bestSeller?: string,
    @Query('seasonal') seasonal?: string,
    @Query('dealOfDay') dealOfDay?: string,
    @Query('organic') organic?: string,
    @Query('sort') sort?: ProductQueryParams['sort'],
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.catalog.listProducts({
      search,
      category,
      citySlug,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      inStockOnly: inStock === 'true',
      featured: featured === 'true',
      bestSeller: bestSeller === 'true',
      seasonal: seasonal === 'true',
      dealOfDay: dealOfDay === 'true',
      organic: organic === 'true',
      sort,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Public()
  @Get('products/:slug')
  getProduct(@Param('slug') slug: string, @Query('city') citySlug?: string) {
    return this.catalog.getProductBySlug(slug, citySlug);
  }
}
