import { Module } from '@nestjs/common';
import { AssistantController } from './assistant.controller';
import { CatalogModule } from '../catalog/catalog.module';

@Module({
  imports: [CatalogModule],
  controllers: [AssistantController],
})
export class AssistantModule {}
