import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested
} from 'class-validator';
import { OrderItemDto } from './order-item.dto';

export class CreateOrderDto {
  @IsEmail()
  email!: string;  

  @IsOptional()
  @IsString()
  customerName?: string;

  @IsOptional()
  @IsString()
  customerImage?: string;

  @IsString()
  placeId!: string;  

  @IsString()
  formattedAddress!: string;  

  @IsNumber()
  lat!: number;  

  @IsNumber()
  lng!: number;  

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  @ArrayMinSize(1)
  items!: OrderItemDto[];  

  @IsInt()
  totalAmountCents!: number;  

  @IsNotEmpty()
  @IsString()
  paymentMethodId!: string;  
}
