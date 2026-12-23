import 'dotenv/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common/pipes/validation.pipe';
import { ClassSerializerInterceptor } from '@nestjs/common/serializer/class-serializer.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // pipe para validar os dados de entrada, aplicando os decorators de validação do class-validator
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );

  // interceptor para transformar as entidades em objetos JSON, aplicando os decorators @Exclude e @Expose
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
